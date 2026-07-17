from .prompt import generate_prompt
import ollama

def process_llm_request(text: str) -> any:
    prompt = generate_prompt(text)

    client = ollama.Client(host='http://localhost:11434')

    response = client.chat(
        model='qwen2.5',
        messages=[{'role': 'user', 'content': prompt}]
    )

    return response.message.content