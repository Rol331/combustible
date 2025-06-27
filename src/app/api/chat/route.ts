import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { prompt } = await request.json();

    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'deepseek-r1:1.5b',
        prompt,
        stream: true
      })
    });

    // Configurar el streaming de la respuesta
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let responseText = '';

    if (!reader) {
      throw new Error('No se pudo obtener el lector de la respuesta');
    }

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.trim());
      
      for (const line of lines) {
        try {
          const data = JSON.parse(line);
          if (data.response) {
            responseText += data.response;
          }
        } catch (e) {
          console.error('Error al procesar el chunk:', e);
        }
      }
    }

    return NextResponse.json({ response: responseText });

  } catch (error) {
    console.error('Error al comunicarse con Ollama:', error);
    return NextResponse.json(
      { error: 'Error en el servidor' },
      { status: 500 }
    );
  }
} 