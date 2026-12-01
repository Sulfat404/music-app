from yandex_music import Client

def on_code(code):
    print(f'Откройте {code.verification_url} и введите код: {code.user_code}')

client = Client()
token = client.device_auth(on_code=on_code)

print(f'Ваш access_token: {token.access_token}')