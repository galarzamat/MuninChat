import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-inicio',
  imports: [CommonModule, FormsModule],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  readonly logoUrl = 'munin_cuervo.jpeg';

  logoError = false;

  CodigoSala = '';
  errorMensaje = '';

  nuevaSalaCodigo = '';
  errorCrearMensaje = '';

  private readonly salaRegex = /^[a-zA-Z0-9-]{3,40}$/;

  private readonly reinosNordicos = [
    'bifrost',
    'asgard',
    'midgard',
    'valhalla',
    'vanaheim',
    'alfheim',
    'nidavellir',
  ];

  constructor(private router: Router) {}

  generarSalaAleatoria(): void {
    const reino = this.reinosNordicos[Math.floor(Math.random() * this.reinosNordicos.length)];
    const numero = Math.floor(1000 + Math.random() * 9000);
    this.nuevaSalaCodigo = `${reino}-${numero}`;
    this.errorCrearMensaje = '';
  }

  goToSala(): void {
    const codigoLimpio = this.CodigoSala.trim();
    if (!this.salaRegex.test(codigoLimpio)) {
      this.errorMensaje =
        'Ingresá un nombre de sala válido (mínimo 3 caracteres alfanuméricos o guiones).';
      return;
    }

    this.errorMensaje = '';
    this.router.navigate(['/chat', codigoLimpio]);
  }

  crearSala(): void {
    const codigoLimpio = this.nuevaSalaCodigo.trim();
    if (!this.salaRegex.test(codigoLimpio)) {
      this.errorCrearMensaje =
        'Ingresá un nombre de sala válido (mínimo 3 caracteres alfanuméricos o guiones).';
      return;
    }

    this.errorCrearMensaje = '';
    this.router.navigate(['/chat', codigoLimpio]);
  }
}
