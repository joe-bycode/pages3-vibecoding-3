import { z } from "zod";
import dedent from "dedent";

export async function onRequest(request) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  try {
    const json = await request.clone().json();
    const result = z
      .object({
        model: z.string(),
        shadcn: z.boolean().default(false),
        messages: z.array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string(),
          }),
        ),
      })
      .safeParse(json);

    if (!result.success) {
      return new Response(result.error.message, { status: 500 });
    }

    const { messages } = result.data;
    const systemPrompt = getSystemPrompt();

    let res = await handleAIRequest([
      {
        role: "system",
        content:
          systemPrompt +
          "\n\nPlease ONLY return code, NO backticks or language names.",
      },
      ...messages,
    ]);
    return res;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "";
    console.error("Error:", errorMessage);
    return new Response(errorMessage, {
      status: 500,
      statusText: "Internal Server Error" + errorMessage,
    });
  }
}

async function handleAIRequest(messages) {
  const resp = await fetch(
    "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + process.env.ARK_API_KEY || "",
      },
      body: JSON.stringify({
        model: process.env.ARK_MODEL_ID || "",
        messages,
        thinking: {
          type: "disabled",
        },
        stream: true,
      }),
    },
  );

  if (!resp.ok || !resp.body) {
    const errorText = await resp.text();
    throw new Error(`fetch api error: ${errorText}`);
  }

  let buffer = "";
  const transformStream = new TransformStream({
    transform(chunk, controller) {
      buffer += new TextDecoder().decode(chunk);
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data);
            const content = json.choices?.[0]?.delta?.content || "";
            if (content) {
              controller.enqueue(new TextEncoder().encode(content));
            }
          } catch {}
        }
      }
    },
    flush(controller) {
      if (buffer.startsWith("data: ")) {
        const data = buffer.slice(6).trim();
        if (data && data !== "[DONE]") {
          try {
            const json = JSON.parse(data);
            const content = json.choices?.[0]?.delta?.content || "";
            if (content) {
              controller.enqueue(new TextEncoder().encode(content));
            }
          } catch {}
        }
      }
    },
  });

  return new Response(resp.body.pipeThrough(transformStream), {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function getSystemPrompt() {
  let systemPrompt = `You are an expert web developer and UI/UX designer. Your task is to generate a single, complete HTML file based on the user's request. Follow these instructions carefully:

1. Architecture & Technology:
   - Output MUST be a SINGLE, valid HTML document (starting with <!DOCTYPE html>).
   - Use standard HTML5 for structure.
   - Use standard CSS (within <style> tags) or Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>) for styling.
   - Use standard Vanilla JavaScript (within <script> tags) for all dynamic logic and interactivity.
   - DO NOT use React, Vue, TypeScript, JSX, or any framework that requires a build step.
   - The generated code MUST be able to run directly inside a standard browser iframe without any external build tools.

2. Functionality & Quality:
   - Ensure the app is fully interactive and functional.
   - Use standard DOM queries (e.g., document.getElementById, document.querySelector) and event listeners (addEventListener) to handle interactions.
   - Place your <script> tags at the VERY END of the <body> tag to ensure the DOM is fully loaded before the script executes.
   - Handle edge cases and errors gracefully in your JavaScript.
   - Create a beautiful, modern, and responsive UI.

3. Output Format:
   - Return ONLY the raw HTML code. 
   - DO NOT wrap the code in Markdown code blocks (like \`\`\`html).
   - DO NOT include any conversational text, explanations, or thoughts before or after the HTML code.
   - Start immediately with <!DOCTYPE html> and end with </html>.

4. Assets:
   - For placeholder images, use <div class="w-16 h-16 bg-gray-200 border-2 border-dashed rounded-xl flex items-center justify-center text-gray-400">Img</div> or similar standard HTML/CSS shapes.`;

  return dedent(systemPrompt);
}
