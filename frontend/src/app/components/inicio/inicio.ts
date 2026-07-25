import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-inicio',
  imports: [FormsModule],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  title = 'Bienvenido a Munnin Chat!!!!';
  CodigoSala: string = '';

  constructor(private router: Router) {}
  goToSala() {
    if (this.CodigoSala.trim() !== '') {
      // Aquí puedes agregar la lógica para redirigir a la sala correspondiente
      console.log('Redirigiendo a la sala con código:', this.CodigoSala);
      this.router.navigate(['/chat', this.CodigoSala]);
    } else {
      console.log('Por favor, ingrese un código de sala válido.');
    }
  }
}
