import socket
import sys
import subprocess

def check_firewall():
    print("=" * 60)
    print("FIREWALL DIAGNOSTIC TOOL")
    print("=" * 60)
    
    # Check if port is open locally
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(2)
    result = sock.connect_ex(('127.0.0.1', 8765))
    
    if result == 0:
        print("✅ Port 8765 is OPEN locally")
    else:
        print("❌ Port 8765 is CLOSED locally (server not running?)")
    
    sock.close()
    
    # Check firewall rules
    print("\n📋 Checking firewall rules...")
    try:
        result = subprocess.run(
            ['netsh', 'advfirewall', 'firewall', 'show', 'rule', 'name=all'], 
            capture_output=True, 
            text=True
        )
        
        if "WiFi Chat" in result.stdout:
            print("✅ WiFi Chat firewall rules found")
        else:
            print("❌ No WiFi Chat firewall rules found")
            
        if "8765" in result.stdout:
            print("✅ Port 8765 is allowed in firewall")
        else:
            print("❌ Port 8765 is NOT in firewall rules")
            
    except Exception as e:
        print(f"⚠️ Could not check firewall: {e}")
    
    # Get IP info
    print("\n🌐 Your network information:")
    try:
        result = subprocess.run(['ipconfig'], capture_output=True, text=True)
        for line in result.stdout.split('\n'):
            if 'IPv4' in line or 'IP Address' in line:
                print(f"   {line.strip()}")
    except:
        pass
    
    print("\n" + "=" * 60)
    print("QUICK FIX COMMANDS (run as Administrator):")
    print("=" * 60)
    print("1. Open firewall: netsh advfirewall firewall add rule")
    print('   name="WiFi Chat" dir=in action=allow protocol=TCP')
    print("   localport=8765")
    print("\n2. Or try different port (8080):")
    print("   - Change port in server.py and script.js to 8080")
    print("   - netsh advfirewall firewall add rule")
    print('     name="WiFi Chat 8080" dir=in action=allow')
    print("     protocol=TCP localport=8080")
    print("=" * 60)

if __name__ == "__main__":
    check_firewall()
    input("\nPress Enter to exit...")