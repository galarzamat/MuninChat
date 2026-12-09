package com.example.backend; // o tu paquete

public class Mensaje {
    private String tipo;        // "KEY_EXCHANGE" o "CHAT"
    private String remitente;
    private String texto;       // En CHAT lleva el mensaje cifrado en Base64
    private String publicKey;   // En KEY_EXCHANGE lleva la llave pública ECDH
    private String iv;          // En CHAT lleva el vector de inicialización
    private boolean esRespuesta;

    // 1. Constructor vacío OBLIGATORIO para Jackson
    public Mensaje() {
    }

    public Mensaje(String texto, String remitente) {
        this.texto = texto;
        this.remitente = remitente;
    }

    // 2. Getters y Setters OBLIGATORIOS
    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public String getRemitente() {
        return remitente;
    }

    public void setRemitente(String remitente) {
        this.remitente = remitente;
    }

    public String getTexto() {
        return texto;
    }

    public void setTexto(String texto) {
        this.texto = texto;
    }

    public String getPublicKey() {
        return publicKey;
    }

    public void setPublicKey(String publicKey) {
        this.publicKey = publicKey;
    }

    public String getIv() {
        return iv;
    }

    public void setIv(String iv) {
        this.iv = iv;
    }

    public boolean isEsRespuesta() {
        return esRespuesta;
    }

    public void setEsRespuesta(boolean esRespuesta) {
        this.esRespuesta = esRespuesta;
    }
}