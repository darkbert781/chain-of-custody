import urllib.request
import urllib.parse
import base64
import zlib
import sys

def render_plantuml(input_file, output_file):
    with open(input_file, 'r', encoding='utf-8') as f:
        text = f.read()
    
    # Kroki encoding: zlib compress + base64 (url safe)
    compressed = zlib.compress(text.encode('utf-8'), 9)
    encoded = base64.urlsafe_b64encode(compressed).decode('utf-8')
    
    url = f"https://kroki.io/plantuml/png/{encoded}"
    
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
        with urllib.request.urlopen(req) as response, open(output_file, 'wb') as out_file:
            out_file.write(response.read())
        print(f"Successfully generated {output_file} via Kroki API!")
    except Exception as e:
        print(f"Failed to fetch image: {e}")

if __name__ == "__main__":
    render_plantuml("04_sequence_simple.puml", "04_sequence_simple.png")
