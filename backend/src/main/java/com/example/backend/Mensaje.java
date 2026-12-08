package com.example.backend; // o tu paquete

public class Mensaje {
    private String id;
    private String texto;
    private String remitente;

    // 1. Constructor vacío OBLIGATORIO para Jackson
    public Mensaje() {
    }

    public Mensaje(String id, String texto, String remitente) {
        this.id = id;
        this.texto = texto;
        this.remitente = remitente;
    }

    // 2. Getters y Setters OBLIGATORIOS
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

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