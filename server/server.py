import asyncio
import websockets
import json
import socket
from datetime import datetime
import sys

class ChatServer:
    def __init__(self):
        self.clients = {}
        print("✅ Chat Server Initialized")
    
    async def handle_connection(self, websocket, path):
        """
        Handle WebSocket connections
        Note: 'path' parameter is required by websockets library
        """
        client_ip = websocket.remote_address[0]
        print(f"✅ New connection from {client_ip}")
        
        try:
            async for message in websocket:
                try:
                    data = json.loads(message)
                    print(f"📩 Received: {data}")
                    
                    if data['type'] == 'join':
                        username = data['username']
                        self.clients[websocket] = username
                        print(f"👤 {username} joined")
                        
                        # Send welcome to all
                        welcome = {
                            'type': 'system',
                            'content': f"{username} joined!",
                            'users': list(self.clients.values())
                        }
                        await self.broadcast(welcome)
                        
                    elif data['type'] == 'message':
                        username = self.clients.get(websocket, 'Unknown')
                        chat_msg = {
                            'type': 'message',
                            'username': username,
                            'content': data['content'],
                            'timestamp': datetime.now().strftime("%H:%M:%S")
                        }
                        await self.broadcast(chat_msg)
                        
                except json.JSONDecodeError:
                    print(f"⚠️ Invalid JSON from {client_ip}")
                    
        except websockets.exceptions.ConnectionClosed:
            print(f"📤 Connection closed by {client_ip}")
        except Exception as e:
            print(f"❌ Error: {e}")
        finally:
            # Clean up disconnected client
            if websocket in self.clients:
                username = self.clients[websocket]
                del self.clients[websocket]
                print(f"👋 {username} left")
                
                leave_msg = {
                    'type': 'system',
                    'content': f"{username} left",
                    'users': list(self.clients.values())
                }
                await self.broadcast(leave_msg)
    
    async def broadcast(self, data):
        """Send data to all connected clients"""
        if not self.clients:
            return
            
        message = json.dumps(data)
        tasks = []
        for client in list(self.clients.keys()):
            try:
                tasks.append(client.send(message))
            except:
                pass
        if tasks:
            await asyncio.gather(*tasks)


def create_handler(server):
    """Factory function to create handler with correct signature"""
    async def handler(websocket, path):
        await server.handle_connection(websocket, path)
    return handler


def get_ip_address():
    """Get server IP address"""
    try:
        # Method 1: Get WiFi IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        wifi_ip = s.getsockname()[0]
        s.close()
        
        # Method 2: Get all IPs
        hostname = socket.gethostname()
        all_ips = socket.gethostbyname_ex(hostname)[2]
        
        ips = []
        if wifi_ip not in ['127.0.0.1', '0.0.0.0']:
            ips.append(wifi_ip)
        
        for ip in all_ips:
            if ip.startswith('192.168.') or ip.startswith('10.'):
                if ip not in ips:
                    ips.append(ip)
        
        return ips if ips else ['127.0.0.1']
    except:
        return ['127.0.0.1']


async def main():
    server = ChatServer()
    
    # Get IP addresses
    ips = get_ip_address()
    port = 8765
    
    print("=" * 60)
    print("🚀 WIFI CHAT SERVER - FINAL FIXED VERSION")
    print("=" * 60)
    print(f"📡 Available IP addresses (use ANY of these):")
    for i, ip in enumerate(ips, 1):
        print(f"   {i}. {ip}")
    print(f"🔌 Port: {port}")
    print(f"🌐 WebSocket URL: ws://{ips[0]}:{port}")
    print("=" * 60)
    print("Waiting for connections...")
    print("=" * 60)
    
    try:
        # Create handler with correct signature
        handler = create_handler(server)
        
        # Start server
        async with websockets.serve(handler, "0.0.0.0", port):
            print("✅ Server started successfully!")
            print("💡 Connect from browser using one of the IPs above")
            print("💡 Test connection: ws://10.232.89.10:8765")
            await asyncio.Future()  # Run forever
            
    except Exception as e:
        print(f"❌ Failed to start server: {e}")
        input("Press Enter to exit...")


if __name__ == "__main__":
    # Windows compatibility
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n👋 Server stopped by user")
    except Exception as e:
        print(f"❌ Error: {e}")
        input("Press Enter to exit...")