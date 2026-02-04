# test_client.py - Run in separate terminal
import asyncio
import websockets
import json

async def test():
    try:
        async with websockets.connect('ws://10.232.89.10:8765') as websocket:
            print("✅ Connected to server!")
            
            # Send join message
            await websocket.send(json.dumps({
                'type': 'join',
                'username': 'PythonTest'
            }))
            
            # Listen for responses
            response = await websocket.recv()
            print(f"📩 Server response: {response}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

asyncio.run(test())