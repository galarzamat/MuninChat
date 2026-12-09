import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { WebsocketService, Mensaje } from '../../services/websocket';
import { CryptoService } from '../../services/crypto';
import { Subscription } from 'rxjs';
import { ActivatedRoute } from '@angular/router';

interface MensajeVista {
  texto: string;
  esMio: boolean;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.html',
  styleUrls: ['./chat.css']
})
export class ChatComponent implements OnInit, OnDestroy {
  salaId: string = 'sala1';
  miUsuarioId: string = crypto.randomUUID();
  miClavePublica: string = '';
  nuevoMensaje: string = '';
  canalSeguroListo = signal<boolean>(false);

  listaMensajes = signal<MensajeVista[]>([
    { texto: '¡Bienvenido a MuninChat! Esperando intercambio de llaves...', esMio: false }
  ]);

  private socketSubscription!: Subscription;

  constructor(
    private wsService: WebsocketService,
    private cryptoService: CryptoService,
    private route: ActivatedRoute
  ) {}

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('SalaId');
    if (id) {
      this.salaId = id;
    }

    // 1. Generamos el par de llaves ECDH antes de abrir la conexión
    this.miClavePublica = await this.cryptoService.generarParDeLlaves();

    // 2. Conectamos y, apenas STOMP confirme conexión, enviamos nuestra llave pública
    this.socketSubscription = this.wsService
      .conectar(this.salaId, () => {
        this.wsService.enviarMensaje(this.salaId, {
          tipo: 'KEY_EXCHANGE',
          remitente: this.miUsuarioId,
          publicKey: this.miClavePublica,
          esRespuesta: false
        });
      })
      .subscribe({
        next: async (mensajeRecibido: Mensaje) => {
          // Ignoramos nuestros propios mensajes que rebotan del servidor
          if (mensajeRecibido.remitente === this.miUsuarioId) {
            return;
          }

          // CASO A: Intercambio de llaves (Handshake)
          if (mensajeRecibido.tipo === 'KEY_EXCHANGE' && mensajeRecibido.publicKey) {
            await this.cryptoService.derivarClaveCompartida(mensajeRecibido.publicKey);
            this.canalSeguroListo.set(true);

            // Si el otro usuario inició el intercambio, le devolvemos nuestra llave pública
            if (!mensajeRecibido.esRespuesta) {
              this.wsService.enviarMensaje(this.salaId, {
                tipo: 'KEY_EXCHANGE',
                remitente: this.miUsuarioId,
                publicKey: this.miClavePublica,
                esRespuesta: true
              });
            }
            return;
          }

          // CASO B: Mensaje de chat cifrado
          if (mensajeRecibido.tipo === 'CHAT' && mensajeRecibido.texto && mensajeRecibido.iv) {
            try {
              const textoDescifrado = await this.cryptoService.descifrarMensaje(
                mensajeRecibido.texto,
                mensajeRecibido.iv
              );
              this.listaMensajes.update((mensajes) => [
                ...mensajes,
                { texto: textoDescifrado, esMio: false }
              ]);
            } catch (error) {
              console.error('Error al descifrar el mensaje recibido:', error);
            }
          }
        }
      });
  }

  async enviarMensajeReal(): Promise<void> {
    const textoAEnviar = this.nuevoMensaje.trim();
    if (!textoAEnviar) return;

    if (!this.cryptoService.tieneClaveCompartida()) {
      alert('Esperando a que otro usuario entre a la sala para completar el intercambio de llaves.');
      return;
    }

    // 1. Ciframos el texto plano con AES-GCM-256
    const { ciphertext, iv } = await this.cryptoService.cifrarMensaje(textoAEnviar);

    const payload: Mensaje = {
      tipo: 'CHAT',
      remitente: this.miUsuarioId,
      texto: ciphertext,
      iv: iv
    };

    // 2. Pintamos el texto limpio en nuestra pantalla
    this.listaMensajes.update((mensajes) => [
      ...mensajes,
      { texto: textoAEnviar, esMio: true }
    ]);

    // 3. Enviamos el mensaje cifrado al servidor
    this.wsService.enviarMensaje(this.salaId, payload);
    this.nuevoMensaje = '';
  }

  ngOnDestroy(): void {
    if (this.socketSubscription) {
      this.socketSubscription.unsubscribe();
    }
    this.wsService.desconectar();
  }
}