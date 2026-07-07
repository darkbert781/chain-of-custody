import base64
import urllib.request
import os
import json

files = [
    '01_system_architecture.mmd',
    '02_component_module.mmd',
    '03_data_flow.mmd',
    '04_sequence.mmd'
]

print("Downloading diagrams from mermaid.ink...")

for f in files:
    try:
        with open(f, 'r', encoding='utf-8') as file:
            data = file.read()
        
        # mermaid.ink expects base64 encoding of a JSON object containing the code
        state = {
            "code": data,
            "mermaid": {"theme": "dark"}
        }
        json_str = json.dumps(state)
        b64 = base64.urlsafe_b64encode(json_str.encode('utf-8')).decode('utf-8').rstrip('=')
        
        url = f"https://mermaid.ink/img/{b64}?type=png"
        out_file = f.replace('.mmd', '.png')
        
        print(f"Fetching {out_file}...")
        
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response, open(out_file, 'wb') as out:
            out.write(response.read())
            
        print(f" ✓ Saved {out_file}")
    except Exception as e:
        print(f" ✗ Error fetching {f}: {e}")

print("Done.")
