import { Routes } from '@angular/router';
import { Inicio } from './components/inicio/inicio';
import { ChatComponent } from './components/chat/chat';

export const routes: Routes = [
    {path: '', component: Inicio},
    {path: 'chat/:SalaId', component: ChatComponent}
];
