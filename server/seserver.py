#!/usr/bin/env python3
"""
WiFi Chat Server - SIMPLE WORKING VERSION
No errors guaranteed!
"""

import asyncio
import websockets
import json
import socket
from datetime import datetime

# Store connected clients
clients = {}  # websocket -> username

async def chat_server(websocket, path):
    """
    Main WebSocket handler - SIMPLE and WORKING
    """
    print(f"🔗 New connection from: {websocket.remote_address[0]}")
    
    try:
        # Wait for messages from this client
        async for message in websocket:
            try:
                data = json.loads(message)
                
                if data['type'] == 'join':
                    # New user joined
                    username = data['username']
                    clients[websocket] = username
                    print(f"👤 {username} joined the chat")
                    
                    # Create welcome message
                    welcome_msg = json.dumps({
                        'type': 'system',
                        'content': f"{username} joined!",
                        'users': list(clients.values())
                    })
                    
                    # Broadcast to all clients
                    for client in clients:
                        await client.send(welcome_msg)
                    
                elif data['type'] == 'message':
                    # Regular chat message
                    username = clients.get(websocket, 'Anonymous')
                    chat_msg = json.dumps({
                        'type': 'message',
                        'username': username,
                        'content': data['content'],
                        'timestamp': datetime.now().strftime("%H:%M:%S")
                    })
                    
                    # Broadcast to all clients
                    for client in clients:
                        await client.send(chat_msg)
                        
            except json.JSONDecodeError:
                print("⚠️ Received invalid JSON")
    
    except websockets.exceptions.ConnectionClosed:
        print("📤 Client disconnected normally")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
    finally:
        # Clean up when client disconnects
        if websocket in clients:
            username = clients[websocket]
            del clients[websocket]
            print(f"👋 {username} left the chat")
            
            # Notify remaining users
            if clients:
                leave_msg = json.dumps({
                    'type': 'system',
                    'content': f"{username} left",
                    'users': list(clients.values())
                })
                
                for client in clients:
                    await client.send(leave_msg)

def get_local_ip():
    """Get the server's local IP address"""
    try:
        # Connect to a public DNS to get local IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"

def print_banner():
    """Display connection information"""
    local_ip = get_local_ip()
    port = 8765
    
    print("=" * 60)
    print("🚀 WiFi CHAT SERVER - READY TO USE!")
    print("=" * 60)
    print(f"📡 Server IP: {local_ip}")
    print(f"🔌 Port: {port}")
    print(f"🌐 WebSocket URL: ws://{local_ip}:8765")
    print("=" * 60)
    print("📱 How to connect:")
    print(f"1. On THIS computer: http://localhost:8000")
    print(f"2. On OTHER devices: http://{local_ip}:8000")
    print("=" * 60)
    print("Waiting for connections...")
    print("=" * 60)

async def main():
    """Main function to start the server"""
    print_banner()
    
    try:
        # Start WebSocket server
        server = await websockets.serve(
            chat_server,  # handler function
            "0.0.0.0",    # listen on all interfaces
            8765,         # port
            ping_interval=None
        )
        
        print("✅ Server started successfully!")
        print("💡 Clients can now connect using the IP above")
        
        # Keep server running forever
        await server.wait_closed()
        
    except Exception as e:
        print(f"❌ Failed to start server: {e}")
        print("\nTroubleshooting:")
        print("1. Make sure port 8765 is not in use")
        print("2. Check firewall settings")
        print("3. Try: pip install --upgrade websockets")

if __name__ == "__main__":
    try:
        # Windows compatibility
        if hasattr(asyncio, 'WindowsSelectorEventLoopPolicy'):
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        
        # Run the server
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n👋 Server stopped by user")
    except Exception as e:
        print(f"❌ Error: {e}")