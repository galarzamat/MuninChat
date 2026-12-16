import { Injectable } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import { Observable, Subject } from 'rxjs';

export interface Mensaje {
  tipo: 'KEY_EXCHANGE' | 'CHAT' | 'TYPING' | 'FILE';
  remitente: string;
  texto?: string;
  publicKey?: string;
  iv?: string;
  esRespuesta?: boolean;
  ttlSegundos?: number;
  nombreArchivo?: string;
  tipoMime?: string;
}

@Injectable({
  providedIn: 'root'
})
export class WebsocketService {
  private client!: Client;
  private messageSubject = new Subject<Mensaje>();

  constructor() {}

  // Agregamos el callback opcional onConnected
  conectar(salaId: string, onConnected?: () => void): Observable<Mensaje> {
    this.client = new Client({
      brokerURL: 'ws://localhost:8080/chat-room',
      reconnectDelay: 5000,
      debug: (str) => console.log('STOMP: ' + str)
    });

    this.client.onConnect = () => {
      console.log('✅ Conectado exitosamente al Broker STOMP');

      // 1. Primero suscribimos al canal dinámico de la sala
      this.client.subscribe(`/topic/sala/${salaId}`, (message: IMessage) => {
        const payload: Mensaje = JSON.parse(message.body);
        this.messageSubject.next(payload);
      });

      // 2. Ejecutamos la acción inicial (enviar nuestra llave pública)
      if (onConnected) {
        onConnected();
      }
    };

    this.client.onStompError = (frame) => {
      console.error('Error STOMP reportado por el Broker: ' + frame.headers['message']);
      console.error('Detalles: ' + frame.body);
    };

    this.client.activate();
    return this.messageSubject.asObservable();
  }

  enviarMensaje(salaId: string, mensaje: Mensaje): void {
    if (this.client && this.client.connected) {
      this.client.publish({
        destination: `/app/enviar/${salaId}`,
        body: JSON.stringify(mensaje)
      });
    } else {
      console.error('No hay conexión activa con el broker STOMP');
    }
  }

  desconectar(): void {
    if (this.client) {
      this.client.deactivate();
    }
  }
}