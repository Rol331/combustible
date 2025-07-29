import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Verificar que las variables de entorno estén configuradas
    const graphqlUrl = process.env.NEXT_PUBLIC_GRAPHQL_URL;

    if (!graphqlUrl) {
      return NextResponse.json(
        { error: "GraphQL URL no configurada" },
        { status: 500 }
      );
    }

    // Intentar hacer una petición simple al servidor GraphQL
    const response = await fetch(`${graphqlUrl}/graphql`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `
          query HealthCheck {
            __typename
          }
        `,
      }),
      signal: AbortSignal.timeout(5000), // 5 segundos timeout
    });

    if (response.ok) {
      return NextResponse.json({
        status: "ok",
        message: "Servidor disponible",
      });
    } else {
      return NextResponse.json(
        { error: "Servidor no responde correctamente" },
        { status: response.status }
      );
    }
  } catch (error) {
    console.error("Error en health check:", error);
    return NextResponse.json(
      { error: "Error de conectividad" },
      { status: 503 }
    );
  }
}

export async function HEAD() {
  return NextResponse.json({ status: "ok" });
}
