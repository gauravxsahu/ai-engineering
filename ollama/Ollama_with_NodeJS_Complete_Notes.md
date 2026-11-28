# Ollama with Node.js --- Complete Notes

## 1. What is Ollama?

Ollama is a tool for downloading, managing, and running open-weight
language models on your own computer or server.

Examples of models available through Ollama include Qwen, Llama, Gemma,
Mistral, and others.

Ollama is **not an AI model**. It is a runtime and model-management
tool. You choose a model, Ollama loads it, runs inference, and makes it
available through a local API.

### Important terms

  Term            Meaning
  --------------- ---------------------------------------------
  Ollama          Tool/runtime for running models
  Model           The trained AI system, such as Qwen
  Model weights   Learned numerical parameters of a model
  Inference       Running a model to get an output
  Local model     A model executed on your own machine/server
  Ollama API      HTTP API that applications can call

## 2. How Ollama works

A typical local setup looks like this:

``` text
React / Postman
      |
      | HTTP request
      v
Node.js + Express (your backend)
      |
      | HTTP request to localhost:11434
      v
Ollama service
      |
      v
Downloaded model (for example, qwen2.5:3b)
      |
      v
Inference on your computer
      |
      v
Generated response
      |
      v
Node.js sends response to client
```

Ollama normally exposes its local API at:

``` text
http://localhost:11434
```

Your Node.js application calls this API. The model runs on the machine
where Ollama is running.

## 3. Install Ollama on Ubuntu

Open a terminal and run the official installation command:

``` bash
curl -fsSL https://ollama.com/install.sh | sh
```

Check that it is installed:

``` bash
ollama --version
```

Official download and installation instructions:
https://ollama.com/download

## 4. Download and run a model

For a learning example, you can start with Qwen 2.5 3B, if it is
suitable for your machine:

``` bash
ollama run qwen2.5:3b
```

The first run downloads the model if it is not already present, then
opens an interactive chat in the terminal.

Try a prompt:

``` text
Explain RAG in simple words.
```

Exit interactive chat:

``` text
/bye
```

You can also download a model without entering interactive chat:

``` bash
ollama pull qwen2.5:3b
```

List downloaded models:

``` bash
ollama list
```

See available model details:

``` bash
ollama show qwen2.5:3b
```

Browse available models: https://ollama.com/library

**Note:** Model sizes and hardware requirements vary. A 3B model is only
a starting example, not a guarantee that it will run well on every
laptop. Check the model's size and your available RAM/VRAM before
downloading.

## 5. Does the model terminal need to stay open?

No. You do not need to keep the interactive command
`ollama run qwen2.5:3b` open just to use the model from Node.js.

There are two different things:

-   `ollama run <model>`: opens an interactive terminal chat.
-   Ollama service: runs in the background and serves API requests.

When Ollama is installed as a Linux system service, check it with:

``` bash
sudo systemctl status ollama
```

Start it if needed:

``` bash
sudo systemctl start ollama
```

Enable it to start automatically at boot:

``` bash
sudo systemctl enable ollama
```

If you installed Ollama in a way that does not create a system service,
you may need to start the server manually in a separate terminal:

``` bash
ollama serve
```

Do not start a second server if the service is already running; it may
report that the port is already in use.

Check the local API:

``` bash
curl http://localhost:11434/api/tags
```

This should return information about the models available to Ollama.

## 6. Useful Ollama commands

  Command                    Purpose
  -------------------------- ----------------------------------------
  `ollama --version`         Show installed version
  `ollama run qwen2.5:3b`    Start interactive chat
  `ollama pull qwen2.5:3b`   Download a model
  `ollama list`              List downloaded models
  `ollama show qwen2.5:3b`   Show model information
  `ollama ps`                Show models currently loaded in memory
  `ollama stop qwen2.5:3b`   Unload/stop a running model
  `ollama rm qwen2.5:3b`     Remove a downloaded model
  `ollama serve`             Start the Ollama server manually

## 7. Connect Ollama with Node.js

You can call Ollama from Node.js using its JavaScript library or its
HTTP API. This example uses the official `ollama` JavaScript package.

### Step 1: Create a project

``` bash
mkdir ollama-node-demo
cd ollama-node-demo
npm init -y
npm install express ollama
```

Set the project to use ES modules by adding this to `package.json`:

``` json
{
  "type": "module"
}
```

Make sure you have downloaded the model:

``` bash
ollama pull qwen2.5:3b
```

### Step 2: Create `index.js`

``` javascript
import express from "express";
import ollama from "ollama";

const app = express();

app.use(express.json());

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        error: "A non-empty message is required."
      });
    }

    const response = await ollama.chat({
      model: "qwen2.5:3b",
      messages: [
        {
          role: "user",
          content: message
        }
      ],
      stream: false
    });

    return res.json({
      success: true,
      response: response.message.content
    });
  } catch (error) {
    console.error("Ollama request failed:", error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.listen(3000, () => {
  console.log("Node.js server running on http://localhost:3000");
});
```

### Step 3: Start the Node.js backend

``` bash
node index.js
```

Your Express API is now listening on port 3000. Ollama must also be
running in the background.

### Step 4: Test with Postman

Send a `POST` request to:

``` text
http://localhost:3000/chat
```

Choose **Body → raw → JSON**:

``` json
{
  "message": "Explain RAG in simple words."
}
```

Example response:

``` json
{
  "success": true,
  "response": "RAG stands for Retrieval-Augmented Generation..."
}
```

The exact response will vary because the model generates it.

## 8. What happens in the Node.js integration?

When the client sends a request:

1.  Express receives the HTTP request at `/chat`.
2.  The backend reads `message` from the request body.
3.  The `ollama.chat()` function sends a request to the local Ollama
    API.
4.  Ollama finds and loads the requested model if it is not already
    loaded.
5.  The model performs inference on the computer running Ollama.
6.  Ollama returns the generated text.
7.  Express sends that text back to the client as JSON.

The model is not downloaded again for every request. Ollama manages
model files and loading. It may unload a model after an idle period
depending on its configuration and usage.

## 9. Chat history and conversation context

A chat model does not automatically know every previous request made by
your application. To maintain a conversation, your backend generally
sends the relevant message history with each chat request.

Example:

``` javascript
const messages = [
  {
    role: "system",
    content: "You are a helpful AI tutor."
  },
  {
    role: "user",
    content: "What is RAG?"
  },
  {
    role: "assistant",
    content: "RAG stands for Retrieval-Augmented Generation."
  },
  {
    role: "user",
    content: "Can you give me an example?"
  }
];

const response = await ollama.chat({
  model: "qwen2.5:3b",
  messages,
  stream: false
});

console.log(response.message.content);
```

For a real application, store conversation messages in a database and
retrieve the relevant history for each conversation. Do not rely on a
global in-memory array for multi-user production chat.

## 10. Streaming responses

By default, the example above uses `stream: false`, so the backend waits
for the complete answer.

Ollama also supports streaming. With the JavaScript library, a basic
example is:

``` javascript
const stream = await ollama.chat({
  model: "qwen2.5:3b",
  messages: [
    {
      role: "user",
      content: "Explain how an LLM works."
    }
  ],
  stream: true
});

for await (const part of stream) {
  process.stdout.write(part.message.content);
}
```

This prints generated chunks as they arrive. In a web application, you
can forward chunks to the frontend using a suitable streaming response
mechanism such as Server-Sent Events (SSE) or WebSockets.

## 11. Ollama vs Hugging Face Inference API vs Transformers.js

  -----------------------------------------------------------------------
  Feature           Ollama            Hugging Face      Transformers.js
                                      hosted inference  
  ----------------- ----------------- ----------------- -----------------
  Where inference   Your Ollama       Provider          Your Node.js
  runs              machine/server    infrastructure    process/machine

  Model download    Ollama manages it Usually not       Downloads
                                      needed locally    compatible model
                                                        files

  Hosted API        Not required for  Provider          No Hugging Face
  credits           local inference   pricing/credits   hosted inference
                                      apply             charge

  Main purpose      Run local LLMs    Call hosted       Run supported
                                      models            models from
                                                        JavaScript

  Model             Models supported  Models supported  Models/tasks
  compatibility     by Ollama         by the selected   compatible with
                                      provider          Transformers.js
  -----------------------------------------------------------------------

These are different ways of running or accessing models. Transformers.js
is a JavaScript library; Ollama is a model runtime and local API server.

## 12. Important concepts to learn

Learn these in order:

1.  Model download and model management.
2.  Local inference.
3.  Ollama API.
4.  Chat completion.
5.  System prompts and message roles.
6.  Conversation history.
7.  Streaming responses.
8.  Embeddings.
9.  Tool calling.
10. Ollama with LangChain.js.
11. Ollama with LangGraph.js.
12. Deploying a model-serving setup.

## 13. Common problems

### Problem: Connection refused

Possible reason: Ollama service is not running.

Check:

``` bash
sudo systemctl status ollama
```

Start it:

``` bash
sudo systemctl start ollama
```

### Problem: Model not found

Possible reason: The model has not been downloaded, or the model tag is
incorrect.

Check:

``` bash
ollama list
```

Download it:

``` bash
ollama pull qwen2.5:3b
```

Use the exact model name/tag in your Node.js code.

### Problem: Slow responses or out-of-memory errors

Possible reasons include a model that is too large for available
RAM/VRAM, insufficient resources, or multiple models loaded at once.

Try a smaller model, close memory-heavy applications, and check system
resources.

### Problem: Port 11434 is already in use

Ollama may already be running. Check its service status rather than
starting another `ollama serve` process.

## 14. Security and production notes

-   Ollama's local API is generally intended for local access and does
    not require an API key by default.
-   Do not expose port `11434` publicly without appropriate
    authentication, network restrictions, and a secure deployment
    design.
-   Keep your Express backend responsible for authentication,
    authorization, validation, and rate limiting.
-   Model inference consumes your server's CPU, RAM, and possibly GPU.
    Set request limits and consider a queue when many users may submit
    requests.
-   Local inference avoids hosted inference charges, but it is not
    cost-free: you still use your own hardware and electricity.
-   Check each model's license and usage conditions before using it
    commercially.

## 15. Official documentation

-   Ollama website: https://ollama.com/
-   Model library: https://ollama.com/library
-   Ollama documentation: https://docs.ollama.com/
-   API documentation: https://docs.ollama.com/api
-   JavaScript library: https://github.com/ollama/ollama-js

------------------------------------------------------------------------

## Quick revision

Remember these points:

-   Ollama is not an AI model; it runs models.
-   Qwen, Llama, Gemma, and Mistral are examples of models.
-   `ollama pull` downloads a model.
-   `ollama run` opens interactive terminal chat.
-   The Ollama service exposes an API, usually on port `11434`.
-   Node.js can call Ollama without keeping an interactive `ollama run`
    session open.
-   Your model runs on the machine where Ollama is running.
-   Model performance depends on model size and available hardware.
