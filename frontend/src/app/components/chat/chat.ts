
import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { WebsocketService } from '../../services/websocket';
import { Subscription } from 'rxjs';
import { ActivatedRoute } from '@angular/router';

interface Mensaje {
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
  miUsuarioId: string = crypto.randomUUID(); // ID único por pestaña
  nuevoMensaje: string = '';

  // Signal reactivo: fuerza a Angular a pintar en 0ms al recibir por WebSocket
  listaMensajes = signal<Mensaje[]>([
    { texto: '¡Bienvenido a MunninChat!', esMio: false }
  ]);

  private socketSubscription!: Subscription;

  constructor(private wsService: WebsocketService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('SalaId');
    if (id) {
      this.salaId = id;
    }

    this.socketSubscription = this.wsService.conectar(this.salaId).subscribe({
      next: (mensajeRecibido) => {
        // Ignoramos el eco propio para no duplicar el mensaje en la pestaña que envió
        if (mensajeRecibido.remitente === this.miUsuarioId) {
          return;
        }

        this.listaMensajes.update((mensajes) => [
          ...mensajes,
          { texto: mensajeRecibido.texto, esMio: false }
        ]);
      }
    });
  }

  enviarMensajeReal() {
    if (this.nuevoMensaje.trim() === '') return;

    const textoAEnviar = this.nuevoMensaje;

    const payload = {
      texto: textoAEnviar,
      remitente: this.miUsuarioId
    };

    // 1. Lo agregamos localmente al instante
    this.listaMensajes.update((mensajes) => [
      ...mensajes,
      { texto: textoAEnviar, esMio: true }
    ]);

    // 2. Lo enviamos al servidor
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