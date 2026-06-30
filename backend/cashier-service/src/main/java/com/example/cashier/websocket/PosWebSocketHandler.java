package com.example.cashier.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class PosWebSocketHandler extends TextWebSocketHandler {

    private static final Map<String, List<WebSocketSession>> subscriptions = new ConcurrentHashMap<>();
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        subscriptions.values().forEach(list -> list.remove(session));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        try {
            Map<?, ?> data = mapper.readValue(message.getPayload(), Map.class);
            if ("subscribe".equals(data.get("type"))) {
                String outletId = (String) data.get("outletId");
                if (outletId != null) {
                    subscriptions.values().forEach(list -> list.remove(session));
                    subscriptions.computeIfAbsent(outletId, k -> new ArrayList<>()).add(session);
                }
            }
        } catch (Exception e) {
            // Ignore bad messages
        }
    }

    public static void broadcast(String outletId, Object payload) {
        List<WebSocketSession> list = subscriptions.get(outletId);
        if (list == null) return;
        
        ObjectMapper mapper = new ObjectMapper();
        String json;
        try {
            json = mapper.writeValueAsString(payload);
        } catch (Exception e) {
            return;
        }

        TextMessage wsMsg = new TextMessage(json);
        List<WebSocketSession> closed = new ArrayList<>();
        
        for (WebSocketSession s : list) {
            if (s.isOpen()) {
                try {
                    s.sendMessage(wsMsg);
                } catch (IOException e) {
                    closed.add(s);
                }
            } else {
                closed.add(s);
            }
        }
        list.removeAll(closed);
    }
}
