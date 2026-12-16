import { Component, ElementRef, OnDestroy, OnInit, ViewChild, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { WebsocketService, Mensaje } from '../../services/websocket';
import { CryptoService } from '../../services/crypto';
import { Subscription } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';

interface MensajeVista {
  id: string;
  texto?: string;
  esMio: boolean;
  esSistema?: boolean;
  hora?: string;
  ttlSegundos?: number;
  archivoUrl?: string;
  nombreArchivo?: string;
  tamanoArchivo?: string;
  esImagen?: boolean;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chat.html',
  styleUrls: ['./chat.css'],
})
export class ChatComponent implements OnInit, OnDestroy {
  @ViewChild('messagesContainer') private messagesContainer?: ElementRef<HTMLElement>;

  readonly logoUrl = 'munin_cuervo.jpeg';

  readonly ttlPorDefecto = 15;
  readonly maxArchivoBytes = 2 * 1024 * 1024; // 2 MB

  logoError = false;
  salaId = 'sala1';
  miUsuarioId: string = crypto.randomUUID();
  miClavePublica = '';
  nuevoMensaje = '';

  canalSeguroListo = signal<boolean>(false);
  codigoVerificacion = signal<string>('');
  otroEscribiendo = signal<boolean>(false);
  modoEfimero = signal<boolean>(false);
  errorArchivo = signal<string>('');

  listaMensajes = signal<MensajeVista[]>([
    {
      id: 'bienvenida',
      texto: 'Esperando al otro participante para intercambiar llaves · Sesión efímera en memoria',
      esMio: false,
      esSistema: true,
    },
  ]);

  private socketSubscription!: Subscription;
  private typingTimeout: ReturnType<typeof setTimeout> | null = null;
  private errorTimeout: ReturnType<typeof setTimeout> | null = null;
  private ultimoTypingEnviado = 0;
  private autodestruccionTimers: ReturnType<typeof setTimeout>[] = [];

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
          esRespuesta: false,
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
            const yaEstabaListo = this.canalSeguroListo();
            await this.cryptoService.derivarClaveCompartida(mensajeRecibido.publicKey);
            const fingerprint = await this.cryptoService.generarCodigoVerificacion(
              this.miClavePublica,
              mensajeRecibido.publicKey
            );
            this.codigoVerificacion.set(fingerprint);
            this.canalSeguroListo.set(true);

            if (!yaEstabaListo) {
              this.listaMensajes.update((mensajes) => {
                const filtrados = mensajes.filter((m) => m.id !== 'bienvenida');
                return [
                  ...filtrados,
                  {
                    id: 'handshake-ok',
                    texto: 'Intercambio de llaves completado · Sesión efímera en memoria',
                    esMio: false,
                    esSistema: true,
                  },
                ];
              });
              this.scrollAlFinal();
            }

            // Si el otro usuario inició el intercambio, le devolvemos nuestra llave pública
            if (!mensajeRecibido.esRespuesta) {
              this.wsService.enviarMensaje(this.salaId, {
                tipo: 'KEY_EXCHANGE',
                remitente: this.miUsuarioId,
                publicKey: this.miClavePublica,
                esRespuesta: true,
              });
            }
            return;
          }

          // CASO B: Indicador efímero de "Escribiendo..."
          if (mensajeRecibido.tipo === 'TYPING') {
            this.mostrarOtroEscribiendo();
            return;
          }

          // CASO C: Mensaje de texto cifrado
          if (mensajeRecibido.tipo === 'CHAT' && mensajeRecibido.texto && mensajeRecibido.iv) {
            try {
              const textoDescifrado = await this.cryptoService.descifrarMensaje(
                mensajeRecibido.texto,
                mensajeRecibido.iv
              );
              this.ocultarOtroEscribiendo();
              this.agregarMensaje({
                id: crypto.randomUUID(),
                texto: textoDescifrado,
                esMio: false,
                hora: this.obtenerHoraActual(),
                ttlSegundos: mensajeRecibido.ttlSegundos,
              });
            } catch (error) {
              console.error('Error al descifrar el mensaje recibido:', error);
            }
            return;
          }

          // CASO D: Archivo o imagen cifrada
          if (mensajeRecibido.tipo === 'FILE' && mensajeRecibido.texto && mensajeRecibido.iv) {
            try {
              const tipoMime = mensajeRecibido.tipoMime || 'application/octet-stream';
              const archivoUrl = await this.cryptoService.descifrarArchivo(
                mensajeRecibido.texto,
                mensajeRecibido.iv,
                tipoMime
              );
              this.ocultarOtroEscribiendo();
              this.agregarMensaje({
                id: crypto.randomUUID(),
                esMio: false,
                hora: this.obtenerHoraActual(),
                archivoUrl,
                nombreArchivo: mensajeRecibido.nombreArchivo || 'archivo',
                esImagen: tipoMime.startsWith('image/'),
                ttlSegundos: mensajeRecibido.ttlSegundos,
              });
            } catch (error) {
              console.error('Error al descifrar el archivo recibido:', error);
            }
          }
        },
      });
  }

  toggleModoEfimero(): void {
    this.modoEfimero.update((activo) => !activo);
  }

  notificarEscribiendo(): void {
    if (!this.canalSeguroListo()) return;

    const ahora = Date.now();
    // Enviamos como máximo un evento cada 1.5 segundos para no saturar el WebSocket
    if (ahora - this.ultimoTypingEnviado < 1500) return;

    this.ultimoTypingEnviado = ahora;
    this.wsService.enviarMensaje(this.salaId, {
      tipo: 'TYPING',
      remitente: this.miUsuarioId,
    });
  }

  async enviarMensajeReal(): Promise<void> {
    const textoAEnviar = this.nuevoMensaje.trim();
    if (!textoAEnviar || !this.cryptoService.tieneClaveCompartida()) return;

    const ttlSegundos = this.modoEfimero() ? this.ttlPorDefecto : undefined;
    const { ciphertext, iv } = await this.cryptoService.cifrarMensaje(textoAEnviar);

    const payload: Mensaje = {
      tipo: 'CHAT',
      remitente: this.miUsuarioId,
      texto: ciphertext,
      iv,
      ttlSegundos,
    };

    this.agregarMensaje({
      id: crypto.randomUUID(),
      texto: textoAEnviar,
      esMio: true,
      hora: this.obtenerHoraActual(),
      ttlSegundos,
    });

    this.wsService.enviarMensaje(this.salaId, payload);
    this.nuevoMensaje = '';
  }

  async enviarArchivo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    if (!file || !this.cryptoService.tieneClaveCompartida()) return;

    if (file.size > this.maxArchivoBytes) {
      this.mostrarErrorArchivo('El archivo supera el límite máximo permitido de 2 MB.');
      return;
    }

    const ttlSegundos = this.modoEfimero() ? this.ttlPorDefecto : undefined;
    const { ciphertext, iv } = await this.cryptoService.cifrarArchivo(file);
    const tipoMime = file.type || 'application/octet-stream';

    // Mostramos el archivo localmente usando una URL temporal en memoria
    const localUrl = URL.createObjectURL(file);
    this.agregarMensaje({
      id: crypto.randomUUID(),
      esMio: true,
      hora: this.obtenerHoraActual(),
      archivoUrl: localUrl,
      nombreArchivo: file.name,
      tamanoArchivo: this.formatearTamano(file.size),
      esImagen: tipoMime.startsWith('image/'),
      ttlSegundos,
    });

    this.wsService.enviarMensaje(this.salaId, {
      tipo: 'FILE',
      remitente: this.miUsuarioId,
      texto: ciphertext,
      iv,
      nombreArchivo: file.name,
      tipoMime,
      ttlSegundos,
    });
  }

  private agregarMensaje(msg: MensajeVista): void {
    this.listaMensajes.update((mensajes) => [...mensajes, msg]);
    this.scrollAlFinal();

    // Si el mensaje es efímero, programamos su eliminación de la memoria del DOM
    if (msg.ttlSegundos && msg.ttlSegundos > 0) {
      const timer = setTimeout(() => {
        if (msg.archivoUrl) {
          URL.revokeObjectURL(msg.archivoUrl);
        }
        this.listaMensajes.update((mensajes) => mensajes.filter((m) => m.id !== msg.id));
      }, msg.ttlSegundos * 1000);

      this.autodestruccionTimers.push(timer);
    }
  }

  private obtenerHoraActual(): string {
    const ahora = new Date();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    return `${horas}:${minutos}`;
  }

  private formatearTamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  private mostrarErrorArchivo(mensaje: string): void {
    this.errorArchivo.set(mensaje);
    if (this.errorTimeout) {
      clearTimeout(this.errorTimeout);
    }
    this.errorTimeout = setTimeout(() => {
      this.errorArchivo.set('');
    }, 4500);
  }

  private scrollAlFinal(): void {
    queueMicrotask(() => {
      const el = this.messagesContainer?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }

  private mostrarOtroEscribiendo(): void {
    this.otroEscribiendo.set(true);
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
    }
    this.typingTimeout = setTimeout(() => {
      this.otroEscribiendo.set(false);
    }, 2500);
  }

  private ocultarOtroEscribiendo(): void {
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
      this.typingTimeout = null;
    }
    this.otroEscribiendo.set(false);
  }

  ngOnDestroy(): void {
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
    }
    if (this.errorTimeout) {
      clearTimeout(this.errorTimeout);
    }
    this.autodestruccionTimers.forEach((timer) => clearTimeout(timer));
    this.listaMensajes().forEach((msg) => {
      if (msg.archivoUrl) {
        URL.revokeObjectURL(msg.archivoUrl);
      }
    });
    if (this.socketSubscription) {
      this.socketSubscription.unsubscribe();
    }
    this.wsService.desconectar();
  }
}
