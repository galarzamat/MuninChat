package com.example.backend; // o tu paquete

public class Mensaje {
    private String texto;
    private String remitente;

    // 1. Constructor vacío OBLIGATORIO para Jackson
    public Mensaje() {
    }

    public Mensaje(String texto, String remitente) {
        this.texto = texto;
        this.remitente = remitente;
    }

    // 2. Getters y Setters OBLIGATORIOS
    public String getTexto() {
        return texto;
    }

    public void setTexto(String texto) {
        this.texto = texto;
    }

    public String getRemitente() {
        return remitente;
    }

    public void setRemitente(String remitente) {
        this.remitente = remitente;
    }
}