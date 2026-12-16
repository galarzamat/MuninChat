package com.example.backend; // o tu paquete

public class Mensaje {
    private String tipo;          // "KEY_EXCHANGE", "CHAT", "TYPING" o "FILE"
    private String remitente;
    private String texto;         // En CHAT y FILE lleva el contenido cifrado en Base64
    private String publicKey;     // En KEY_EXCHANGE lleva la llave pública ECDH
    private String iv;            // En CHAT y FILE lleva el vector de inicialización (12 bytes Base64)
    private boolean esRespuesta;
    private Integer ttlSegundos;  // Opcional: segundos antes de autodestruir el mensaje (ej. 15)
    private String nombreArchivo; // En FILE lleva el nombre del archivo o imagen
    private String tipoMime;      // En FILE lleva el tipo MIME (ej. image/png)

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

    public Integer getTtlSegundos() {
        return ttlSegundos;
    }

    public void setTtlSegundos(Integer ttlSegundos) {
        this.ttlSegundos = ttlSegundos;
    }

    public String getNombreArchivo() {
        return nombreArchivo;
    }

    public void setNombreArchivo(String nombreArchivo) {
        this.nombreArchivo = nombreArchivo;
    }

    public String getTipoMime() {
        return tipoMime;
    }

    public void setTipoMime(String tipoMime) {
        this.tipoMime = tipoMime;
    }
}