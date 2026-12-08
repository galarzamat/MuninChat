
import { Component, OnInit, OnDestroy } from '@angular/core'; // Agregamos los ciclos de vida
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { WebsocketService } from '../../services/websocket'; // Importamos tu servicio
import { Subscription } from 'rxjs';
import { ActivatedRoute } from '@angular/router';

interface Mensaje {
  id: string;
  texto: string;
  esMio: boolean;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.html', // Tu ruta simplificada
  styleUrls: ['./chat.css']
})
export class ChatComponent implements OnInit, OnDestroy {
  salaId: string = 'sala1';
  nuevoMensaje: string = '';
  listaMensajes: Mensaje[] = [
    { id: 'init', texto: '¡Bienvenido a MunninChat!', esMio: false }
  ];
  
  private socketSubscription!: Subscription;
  private mensajesEnviados = new Set<string>(); // IDs de mensajes que YO envié

  constructor(private wsService: WebsocketService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('SalaId'); 
    if (id) this.salaId = id;

    this.socketSubscription = this.wsService.conectar(this.salaId).subscribe({
      next: (mensajeRecibido) => {
        // Si YO envié este mensaje (viene el eco del servidor), lo ignoro
        if (this.mensajesEnviados.has(mensajeRecibido.id)) {
          this.mensajesEnviados.delete(mensajeRecibido.id); // limpio para no acumular
          return;
        }
        this.listaMensajes.push({
          id: mensajeRecibido.id,
          texto: mensajeRecibido.texto,
          esMio: false
        });
      }
    });
  }

  enviarMensajeReal() {
    if (this.nuevoMensaje.trim() === '') return;

    const mensajeId = crypto.randomUUID(); // ID único para este mensaje
    const payload = {
      id: mensajeId,
      texto: this.nuevoMensaje,
      remitente: 'MiUsuario'
    };

    // 1. Registramos el ID para ignorar el eco cuando vuelva del servidor
    this.mensajesEnviados.add(mensajeId);

    // 2. Enviamos al servidor
    this.wsService.enviarMensaje(this.salaId, payload);

    // 3. Optimistic UI: lo mostramos YA como mío
    this.listaMensajes.push({
      id: mensajeId,
      texto: this.nuevoMensaje,
      esMio: true
    });

    this.nuevoMensaje = '';
  }

  ngOnDestroy(): void {
    // Si el usuario se va del chat, destruimos la suscripción para evitar fugas de memoria
    if (this.socketSubscription) {
      this.socketSubscription.unsubscribe();
    }
    this.wsService.desconectar();
  }
}