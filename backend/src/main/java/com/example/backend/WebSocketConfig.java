package com.example.backend;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Habilita el broker en memoria para destinos que comiencen con /topic
        config.enableSimpleBroker("/topic");
        
        // Prefijo para enviar mensajes desde el cliente hacia los métodos @MessageMapping
        config.setApplicationDestinationPrefixes("/app");
        
        // Prefijo opcional para usuarios específicos
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Endpoint WebSocket nativo sin SockJS
        registry.addEndpoint("/chat-room")
                .setAllowedOriginPatterns("*");
    }
}