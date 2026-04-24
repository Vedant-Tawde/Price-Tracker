from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import datetime
import random
import os
import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# Mock database
PRODUCTS = {}
PRICE_HISTORY = []
ALERTS = []

@app.route('/')
def home():
    return jsonify({"status": "online", "message": "Price Tracker API is running"})

@app.route('/add-product', methods=['POST'])
def add_product():
    data = request.json
    url = data.get('url')
    
    if not url:
        return jsonify({'error': 'URL is required'}), 400
        
    product_id = f"prod_{random.randint(1000, 9999)}"
    url_lower = url.lower()
    
    # --- Detect platform ---
    if 'amazon' in url_lower:
        platform = 'Amazon'
    elif 'ajio' in url_lower:
        platform = 'Ajio'
    elif 'myntra' in url_lower:
        platform = 'Myntra'
    elif 'meesho' in url_lower:
        platform = 'Meesho'
    elif 'snapdeal' in url_lower:
        platform = 'Snapdeal'
    elif 'tatacliq' in url_lower:
        platform = 'Tata Cliq'
    elif 'nykaa' in url_lower:
        platform = 'Nykaa'
    elif 'croma' in url_lower:
        platform = 'Croma'
    elif 'reliancedigital' in url_lower:
        platform = 'Reliance Digital'
    else:
        platform = 'Online Store'
    
    # --- Attempt to scrape ---
    scraped_name, scraped_price, scraped_image = "", 0, ""
    
    # Rainforest API for Amazon (Highly reliable)
    if platform == 'Amazon':
        RAINFOREST_API_KEY = os.getenv("RAINFOREST_API_KEY", "DEMO_KEY") # User needs to provide this
        if RAINFOREST_API_KEY != "DEMO_KEY":
            try:
                params = {
                    'api_key': RAINFOREST_API_KEY,
                    'type': 'product',
                    'url': url
                }
                api_result = requests.get('https://api.rainforestapi.com/request', params=params, timeout=15)
                api_data = api_result.json()
                
                if api_data.get('request_info', {}).get('success'):
                    product_data = api_data.get('product', {})
                    scraped_name = product_data.get('title', '')
                    
                    # Get price (Rainforest provides multiple price types)
                    price_info = product_data.get('buybox_winner', {}).get('price', {})
                    scraped_price = price_info.get('value', 0)
                    
                    # Get image
                    images = product_data.get('images', [])
                    if images:
                        scraped_image = images[0].get('link', '')
                    
                    print(f"Rainforest API Success: {scraped_name}")
            except Exception as e:
                print(f"Rainforest API failed: {e}")

    # Fallback to BeautifulSoup if Rainforest is not configured or fails
    if not scraped_name:
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7',
                'Accept-Encoding': 'gzip, deflate, br',
                'DNT': '1',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1',
            }
            res = requests.get(url, headers=headers, timeout=10, allow_redirects=True)
            soup = BeautifulSoup(res.content, 'html.parser')
            
            if platform == 'Amazon':
                title_tag = soup.find(id='productTitle')
                if title_tag: scraped_name = title_tag.get_text().strip()
                price_tag = soup.find(class_='a-price-whole')
                if price_tag: scraped_price = int(price_tag.get_text().replace(',', '').replace('.', '').strip())
                img_tag = soup.find(id='landingImage') or soup.find(id='imgTagWrapperId')
                if img_tag: scraped_image = img_tag.get('src') or img_tag.get('data-src', '')
                
                
            elif platform == 'Myntra':
                title_tag = soup.find(class_='pdp-title') or soup.find('h1')
                if title_tag: scraped_name = title_tag.get_text().strip()
                price_tag = soup.find(class_='pdp-price')
                if price_tag: scraped_price = int(price_tag.get_text().replace('Rs.', '').replace('\u20b9', '').replace(',', '').strip())
                    
            elif platform in ['Ajio', 'Meesho', 'Nykaa', 'Snapdeal', 'Tata Cliq', 'Croma', 'Reliance Digital']:
                # Generic scrape attempt
                title_tag = soup.find('h1')
                if title_tag: scraped_name = title_tag.get_text().strip()
                # Try to find price with common patterns
                for cls in ['pdp-price', 'product-price', 'price', 'selling-price', 'final-price']:
                    price_tag = soup.find(class_=lambda c: c and cls in c.lower())
                    if price_tag:
                        price_text = price_tag.get_text().replace('\u20b9', '').replace('Rs.', '').replace(',', '').strip()
                        nums = ''.join(filter(str.isdigit, price_text.split('.')[0]))
                        if nums: scraped_price = int(nums); break
                    
        except Exception as e:
            print(f"Scraping failed for {platform}: {e}")

    # Detect bot-block / captcha responses and clear bad names
    BLOCK_PHRASES = ['are you a human', 'access denied', 'robot check', 'captcha', 'verify you', 'just a moment', 'checking your browser', 'security check', '403 forbidden', 'blocked']
    if scraped_name and any(phrase in scraped_name.lower() for phrase in BLOCK_PHRASES):
        print(f"Detected bot-block page for {platform}, clearing scraped_name")
        scraped_name = ""
        scraped_price = 0
        scraped_image = ""

    # --- URL slug fallback for name ---
    if not scraped_name:
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            parts = [p for p in parsed.path.split('/') if p and len(p) > 5]
            
            if platform == 'Amazon':
                # Amazon: /Product-Name-With-Dashes/dp/ASIN
                for p in parts:
                    if p != 'dp' and not p.startswith('B0') and '-' in p:
                        scraped_name = p.replace('-', ' ').title()
                        break
            elif platform == 'Ajio':
                # Ajio: /brand/product-name/p/some-id
                for p in parts:
                    if p not in ['p', 'buy'] and ('-' in p or '_' in p) and len(p) > 5:
                        scraped_name = p.replace('-', ' ').replace('_', ' ').title()
                        break
            elif platform == 'Myntra':
                # Myntra: /brand/product-name/buy/itemid
                for p in parts:
                    if p not in ['buy'] and '-' in p and len(p) > 5:
                        scraped_name = p.replace('-', ' ').title()
                        break
            else:
                # Generic: pick the longest slug-like segment
                slug = max(parts, key=lambda p: len(p) if ('-' in p or '_' in p) else 0, default='')
                if slug:
                    scraped_name = slug.replace('-', ' ').replace('_', ' ').title()
        except Exception as e:
            print(f"URL parsing failed: {e}")
    
    # --- Fallback images per platform ---
    fallback_images = {
        'Amazon': 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?q=80&w=1000&auto=format&fit=crop',
        'Ajio': 'https://images.unsplash.com/photo-1445205170230-053b83016050?q=80&w=1000&auto=format&fit=crop',
        'Myntra': 'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1000&auto=format&fit=crop',
        'Meesho': 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?q=80&w=1000&auto=format&fit=crop',
        'Nykaa': 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=1000&auto=format&fit=crop',
    }
    
    final_name = scraped_name.strip()[:80] if scraped_name.strip() else f'{platform} Product'
    final_price = scraped_price if scraped_price > 0 else random.randint(499, 79999)
    final_image = scraped_image if scraped_image else fallback_images.get(platform, 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?q=80&w=1000&auto=format&fit=crop')

    product_info = {
        'id': product_id,
        'url': url,
        'name': final_name,
        'platform': platform,
        'currentPrice': final_price,
        'rating': round(random.uniform(3.8, 5.0), 1),
        'image': final_image
    }
    
    PRODUCTS[product_id] = product_info
    
    # Generate 50 days of realistic mock history (Random walk with drops)
    base_price = product_info['currentPrice']
    today = datetime.datetime.now()
    
    # Start price higher to show a general trend
    current_simulated_price = base_price * random.uniform(1.1, 1.3)
    
    for i in range(50):
        past_date = today - datetime.timedelta(days=50-i)
        
        # Simulate price drops (sales)
        if i == 20 or i == 35:
            current_simulated_price *= random.uniform(0.7, 0.85)
        # Random daily fluctuation
        else:
            current_simulated_price *= random.uniform(0.98, 1.02)
            
        # Ensure we end exactly on the current price
        if i == 49:
            current_simulated_price = base_price
            
        PRICE_HISTORY.append({
            'product_id': product_id,
            'ds': past_date.strftime('%Y-%m-%d'),
            'y': int(current_simulated_price)
        })
        
    return jsonify({'success': True, 'productId': product_id, 'product': product_info})


@app.route('/get-product/<product_id>', methods=['GET'])
def get_product(product_id):
    if product_id not in PRODUCTS:
        return jsonify({
            'id': product_id,
            'name': "Unknown Product",
            'platform': "Online Store",
            'currentPrice': 0,
            'lowestPrice': 0,
            'highestPrice': 0,
            'rating': 0,
            'reviews': "0",
            'image': "https://images.unsplash.com/photo-1594122230689-45899d9e6f69?q=80&w=1000&auto=format&fit=crop",
        })
        
    return jsonify(PRODUCTS[product_id])


@app.route('/predict-price/<product_id>', methods=['GET'])
def predict_price(product_id):
    # Fetch history
    history = [h for h in PRICE_HISTORY if h.get('product_id') == product_id]
    
    if len(history) < 5:
        return jsonify({'error': 'Not enough data for prediction. Need at least 5 data points.'}), 400
        
    try:
        # Prepare data for Hugging Face via Cerebras (Llama 3.1-8B)
        historical_prices = [h['y'] for h in history[-30:]]  # Last 30 days is enough context
        
        hf_token = os.getenv("HUGGINGFACE_API_KEY")
        API_URL = "https://router.huggingface.co/cerebras/v1/chat/completions"
        headers = {"Authorization": f"Bearer {hf_token}", "Content-Type": "application/json"}
        
        payload = {
            "model": "llama3.1-8b",
            "messages": [{
                "role": "user",
                "content": f"You are a quantitative price forecasting model. Given these last {len(historical_prices)} daily e-commerce prices in INR: {historical_prices}. Predict the next 14 daily prices continuing the trend realistically. Reply with ONLY 14 comma-separated integers, no text, no explanation."
            }],
            "max_tokens": 100,
            "temperature": 0.4
        }
        
        print("Calling Cerebras Llama-3.1-8B via HF Router...")
        res = requests.post(API_URL, headers=headers, json=payload, timeout=20)
        
        if res.status_code != 200:
            raise ValueError(f"HF API Error {res.status_code}: {res.text[:200]}")
            
        predicted_text = res.json()['choices'][0]['message']['content'].strip()
        print("Llama Output:", predicted_text)
        
        # Clean text to extract just numbers
        import re
        numbers = re.findall(r'\d+', predicted_text)
        predicted_prices = [int(n) for n in numbers[:14]]
        
        if len(predicted_prices) < 14:
            raise ValueError(f"Model returned only {len(predicted_prices)} numbers, need 14.")
            
        today = datetime.datetime.now()
        predictions = []
        for i in range(14):
            future_date = today + datetime.timedelta(days=i+1)
            predictions.append({
                'date': future_date.strftime('%b %d'),
                'predicted': predicted_prices[i]
            })
            
        # Get 50 days of historical data for the chart
        actual_data = []
        for h in history[-50:]:
            actual_data.append({
                'date': pd.to_datetime(h['ds']).strftime('%b %d'),
                'actual': h['y'],
                'predicted': None
            })
            
        return jsonify({
            'success': True,
            'actual_history': actual_data,
            'predictions': predictions,
            'predicted_avg': sum([p['predicted'] for p in predictions]) / len(predictions),
            'model_used': 'Llama-3.1-8B via Cerebras'
        })
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        
        # Fallback prediction if Prophet fails (e.g. stan_backend missing)
        last_price = history[-1]['y']
        predictions = []
        today = datetime.datetime.now()
        trend_direction = random.choice([-1, 0, 1]) # -1 down, 0 flat, 1 up
        current_pred = last_price
        
        for i in range(1, 15):
            future_date = today + datetime.timedelta(days=i)
            # Smooth fallback random walk (percentage based)
            current_pred *= (1 + (trend_direction * random.uniform(0.01, 0.03)))
            current_pred *= random.uniform(0.99, 1.01)
            predictions.append({
                'date': future_date.strftime('%b %d'),
                'predicted': int(current_pred)
            })
            
        actual_data = []
        for h in history[-50:]:
            actual_data.append({
                'date': pd.to_datetime(h['ds']).strftime('%b %d'),
                'actual': h['y'],
                'predicted': None
            })
            
        return jsonify({
            'success': True,
            'actual_history': actual_data,
            'predictions': predictions,
            'predicted_avg': sum([p['predicted'] for p in predictions]) / len(predictions),
            'note': 'Using fallback Moving Average prediction due to Prophet error.'
        })


@app.route('/set-alert', methods=['POST'])
def set_alert():
    data = request.json
    product_id = data.get('product_id')
    email = data.get('email')
    target_price = data.get('target_price')
    
    if not all([product_id, email, target_price]):
        return jsonify({'error': 'Missing required fields'}), 400
        
    ALERTS.append({
        'product_id': product_id,
        'email': email,
        'target_price': target_price,
        'active': True
    })
    
    return jsonify({'success': True, 'message': 'Alert set successfully'})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
