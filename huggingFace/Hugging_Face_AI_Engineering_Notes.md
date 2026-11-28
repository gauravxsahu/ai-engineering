# Hugging Face --- AI Engineering Notes (JavaScript / Node.js)

## 1. What is Hugging Face?

Hugging Face is a platform and ecosystem for discovering, sharing, and
using machine-learning models, datasets, and related tools.

A useful analogy is:

-   GitHub hosts source-code repositories.
-   Hugging Face Hub hosts model and dataset repositories.

Hugging Face is **not one AI model**. It hosts models created by many
different organizations and people.

Website: https://huggingface.co/

## 2. Important Hugging Face concepts

  -----------------------------------------------------------------------
  Term                                Meaning
  ----------------------------------- -----------------------------------
  Hugging Face Hub                    Platform where model and dataset
                                      repositories are hosted

  Model                               A trained machine-learning system

  Model ID                            The repository identifier, usually
                                      `publisher-or-user/model-name`

  Model weights                       The learned numerical parameters of
                                      a model

  Model card                          Page describing a model, its use,
                                      limitations, and other details

  Dataset                             Data used to train, evaluate, or
                                      test models

  Token                               Secret credential used to
                                      authenticate to Hugging Face
                                      services

  Inference                           Running a trained model to get a
                                      prediction or generated output

  Inference Provider                  A service that hosts model
                                      inference and processes requests

  Transformers.js                     JavaScript library for running
                                      supported transformer models
  -----------------------------------------------------------------------

## 3. Explore the Hugging Face Hub

Open: https://huggingface.co/models

You can search models and filter by task, library, license, and other
properties.

Common tasks include:

  -----------------------------------------------------------------------
  Task                    What it does            Example use
  ----------------------- ----------------------- -----------------------
  Text Generation         Generates text          Chatbots and writing
                                                  assistants

  Text Classification     Assigns labels to text  Spam detection

  Sentiment Analysis      Predicts sentiment      Positive/negative
                                                  review analysis

  Feature Extraction      Produces vector         Embeddings and semantic
                          representations         search

  Image Classification    Predicts image labels   Image recognition

  Object Detection        Finds objects in images Visual inspection

  Automatic Speech        Converts speech to text Transcription
  Recognition                                     

  Text-to-Speech          Generates speech from   Voice applications
                          text                    

  Translation             Translates text         Language translation

  Summarization           Condenses text          Document summaries
  -----------------------------------------------------------------------

A model's task matters. A sentiment-analysis model does not
automatically behave like a general-purpose chatbot.

## 4. What is a Model ID?

A Model ID identifies a repository on the Hugging Face Hub.

Its common form is:

``` text
publisher-or-username/model-name
```

For example:

``` text
Xenova/distilbert-base-uncased-finetuned-sst-2-english
```

Here:

-   `Xenova` is the publisher/namespace.
-   `distilbert-base-uncased-finetuned-sst-2-english` is the repository
    name.

The namespace is not a word you can invent. It must match an existing
accessible repository.

### Where do you find a Model ID?

1.  Open https://huggingface.co/models.
2.  Search for the task or model you need.
3.  Open a model's page.
4.  Copy the repository path shown near the top of the page.
5.  Read the model card before using it.

A Model ID is not automatically compatible with every library or
inference provider.

## 5. Understand a model page

When you open a model repository, check these items:

-   **Model name / ID:** The exact repository identifier.
-   **Model card:** What the model does and how to use it.
-   **Task / pipeline tag:** The task the model is intended for.
-   **Library:** Which libraries can use it.
-   **Files and versions:** The files stored in the repository.
-   **License:** Conditions for use, including possible commercial
    restrictions.
-   **Gated status:** Whether you must accept conditions or request
    access.
-   **Inference Providers:** Whether a hosted provider currently serves
    the model.

Do not assume that every public model has a free hosted API or can run
in Transformers.js.

## 6. What is a Hugging Face Access Token?

A token is a credential that identifies your application or user when
accessing protected Hugging Face services.

It is similar to an API key.

Create and manage tokens here:

https://huggingface.co/settings/tokens

### Common token permission types

  Permission     General purpose
  -------------- -----------------------------------------------------------
  Read           Read accessible repositories and resources
  Write          Make permitted changes, such as uploading to repositories
  Fine-grained   Select specific permissions for the token

For inference, create a token with the required inference permissions.
The exact options shown in the Hugging Face interface can change.

### Store the token safely

Create a `.env` file:

``` env
HF_TOKEN=hf_your_token_here
```

Install dotenv if needed:

``` bash
npm install dotenv
```

Load it in Node.js:

``` javascript
import "dotenv/config";

const token = process.env.HF_TOKEN;

if (!token) {
  throw new Error("HF_TOKEN is missing");
}
```

Add `.env` to `.gitignore`:

``` gitignore
.env
node_modules/
```

Never: - Put a secret token in frontend React code. - Commit `.env` to
GitHub. - Paste a real token into chat, screenshots, or public logs. -
Give a token more permissions than the application needs.

If a token is exposed, revoke or rotate it in your Hugging Face
settings.

## 7. Three ways to use Hugging Face models

There are different ways to access models. They are related, but they
are not the same thing.

### Approach A: Hosted inference with Inference Providers

Your application sends a request to a provider that runs the model on
its infrastructure.

``` text
Node.js backend
      |
      | HTTPS request + token
      v
Hugging Face router / inference provider
      |
      v
Model runs on provider infrastructure
      |
      v
Generated result returned to Node.js
```

Advantages: - You do not need to download model weights to your own
machine. - You do not need to manage the provider's GPU
infrastructure. - Convenient for applications and experiments.

Limitations: - Requires network access. - Availability depends on the
model and provider. - Pricing, credits, rate limits, and quotas depend
on the provider and your account. - A public model is not necessarily
free to run through a hosted API.

Official documentation: https://huggingface.co/docs/inference-providers/

### Approach B: Transformers.js

Transformers.js is a JavaScript library that runs supported transformer
models in JavaScript environments such as Node.js and the browser.

``` text
Node.js application
      |
      v
Transformers.js pipeline
      |
      v
Compatible model files downloaded/cached
      |
      v
Inference runs on your machine
      |
      v
Result
```

Advantages: - JavaScript integration. - Can run supported models
locally. - No per-request Hugging Face hosted-inference charge when
inference is local. - Useful for tasks such as classification,
embeddings, and supported text-generation models.

Limitations: - Not every Hugging Face model is compatible. - Model files
and formats must be supported. - Model size and performance depend on
your machine. - Initial model download usually requires internet access.

Documentation: https://huggingface.co/docs/transformers.js/

### Approach C: Download model weights and use an inference runtime

You can obtain model files and run them using a compatible runtime or
serving system.

Examples of tools include: - Ollama - llama.cpp - vLLM - ONNX Runtime

The exact model format and compatibility requirements depend on the
runtime.

``` text
Hugging Face Hub
      |
      | Download compatible model files
      v
Your computer / server
      |
      v
Inference runtime
      |
      v
Model inference
```

Important: Transformers.js also downloads or accesses model files. The
distinction is that Transformers.js is itself a JavaScript
library/runtime integration, while this third approach gives you the
choice of a separate inference runtime and its supported model formats.

## 8. Use a hosted model with Node.js

This example uses the Hugging Face Inference JavaScript SDK.

### Install

``` bash
npm init -y
npm install @huggingface/inference dotenv
```

Set ES modules in `package.json`:

``` json
{
  "type": "module"
}
```

Add your token to `.env`:

``` env
HF_TOKEN=hf_your_token_here
```

Create `index.js`:

``` javascript
import "dotenv/config";
import { InferenceClient } from "@huggingface/inference";

const token = process.env.HF_TOKEN;

if (!token) {
  throw new Error("HF_TOKEN is missing from .env");
}

const hf = new InferenceClient(token);

async function main() {
  try {
    const response = await hf.chatCompletion({
      // Replace with a model currently supported by an inference provider.
      model: "YOUR_SUPPORTED_CHAT_MODEL_ID",
      messages: [
        {
          role: "user",
          content: "Explain RAG in simple words."
        }
      ],
      max_tokens: 300
    });

    console.log(response.choices[0].message.content);
  } catch (error) {
    console.error("Inference request failed:", error.message);
  }
}

main();
```

Run:

``` bash
node index.js
```

Important: - Replace the placeholder with a real model ID that supports
chat completion through a currently available provider. - Check the
model page's Inference Providers section. - Check provider pricing and
your account's available credits before making requests.

SDK documentation: https://huggingface.co/docs/huggingface.js/

## 9. Understand the chat-completion request

``` javascript
const response = await hf.chatCompletion({
  model: "YOUR_SUPPORTED_CHAT_MODEL_ID",
  messages: [
    {
      role: "user",
      content: "Explain RAG."
    }
  ],
  max_tokens: 300
});
```

  -----------------------------------------------------------------------
  Property                            Meaning
  ----------------------------------- -----------------------------------
  `model`                             Model repository ID supported by
                                      the selected inference route

  `messages`                          Conversation messages sent to the
                                      model

  `role`                              Identifies who sent a message

  `content`                           Text content of a message

  `max_tokens`                        Maximum number of new tokens
                                      requested, subject to
                                      model/provider limits
  -----------------------------------------------------------------------

Common chat roles:

``` javascript
{ role: "system", content: "You are a helpful tutor." }
{ role: "user", content: "What is RAG?" }
{ role: "assistant", content: "RAG means Retrieval-Augmented Generation." }
```

The system message sets behaviour, the user message contains the prompt,
and the assistant message represents a previous model response.

## 10. Use a model locally with Transformers.js

This example performs sentiment analysis locally using a
Transformers.js-compatible model.

### Install

``` bash
npm install @huggingface/transformers
```

### Create `index.js`

``` javascript
import { pipeline } from "@huggingface/transformers";

const classifier = await pipeline(
  "sentiment-analysis",
  "Xenova/distilbert-base-uncased-finetuned-sst-2-english"
);

const result = await classifier(
  "I love learning AI engineering!"
);

console.log(result);
```

Example output:

``` javascript
[
  {
    label: "POSITIVE",
    score: 0.99
  }
]
```

The exact score can vary.

### What does `pipeline()` do?

``` javascript
const classifier = await pipeline(
  "sentiment-analysis",
  "Xenova/distilbert-base-uncased-finetuned-sst-2-english"
);
```

-   First argument: task to perform.
-   Second argument: exact model repository ID.
-   `await`: wait for model loading to finish.
-   Returned function: accepts input and performs inference.

Transformers.js handles the supported model loading,
preprocessing/tokenization, inference, and output processing.

### What is a tokenizer?

A tokenizer converts text into token IDs that a model can process.
Models use their own tokenizer configuration and vocabulary.

Conceptually:

``` text
Text
 |
 v
Tokenizer
 |
 v
Token IDs
 |
 v
Model
 |
 v
Prediction
```

### Important distinction

The example above is a sentiment classifier, not a general-purpose
chatbot. It predicts sentiment labels; it does not generate arbitrary
answers.

For text generation, choose a model that supports the `text-generation`
task and is compatible with Transformers.js. Check its model card and
files first.

Transformers.js documentation:
https://huggingface.co/docs/transformers.js/

## 11. How to check Transformers.js compatibility

Before using a model locally:

1.  Open its Hugging Face model page.
2.  Read the model card and intended task.
3.  Check the library/framework information.
4.  Look for compatible ONNX model files or a Transformers.js usage
    example.
5.  Check model size and hardware requirements.
6.  Test the model with the documented Transformers.js pipeline.

A model ID alone does not guarantee compatibility. For example, a very
large model such as DeepSeek-V3 is not a practical choice for a typical
laptop or a simple Transformers.js experiment.

## 12. Common errors and what they mean

### Error: `Cannot select auto-router when using non-Hugging Face API key`

Meaning: The SDK's automatic routing expects a Hugging Face token, but
the supplied credential is not being recognized as one.

Check: - The `.env` variable name. - That dotenv is loaded before
reading the variable. - That the value is your Hugging Face token, not
another provider's key. - That the token has the required permissions.

### Error: HTTP 402 --- Purchase pre-paid credits

Meaning: The hosted inference request reached the service, but the
account does not have the credits or subscription required for that
request.

Important: - This does not necessarily mean your code is wrong. - A
public model does not imply free hosted inference. - Check current
provider pricing, account credits, and available quotas.

Pricing: https://huggingface.co/docs/inference-providers/pricing

### Error: Model not supported / no provider available

Meaning: The selected model may not be served by a currently available
provider for the requested task.

Check the model page's Inference Providers section and choose a
model/provider combination that supports the task.

### Error: Model files or task are unsupported in Transformers.js

Meaning: The repository may not contain model files or architecture
support required by Transformers.js.

Choose a compatible model and follow its Transformers.js example.

## 13. Hosted inference vs local inference

  ----------------------------------------------------------------------------
  Feature                 Hosted Inference        Local Transformers.js
                          Providers               
  ----------------------- ----------------------- ----------------------------
  Where inference runs    Provider infrastructure Your machine

  Download model to your  Usually not needed      Usually downloads/caches
  machine                                         model files

  Network for each        Yes                     Not required after files are
  inference                                       available

  Hugging Face token      Usually required        Not required for public
                                                  model files

  Usage cost              Provider/account        No hosted inference charge
                          pricing                 

  Hardware                Provider's              Your CPU/GPU and RAM
                          infrastructure          

  Model selection         Provider-supported      Transformers.js-compatible
                          models                  models
  ----------------------------------------------------------------------------

## 14. Hugging Face vs Ollama vs Transformers.js

  -----------------------------------------------------------------------
  Tool                    What it is              Typical use
  ----------------------- ----------------------- -----------------------
  Hugging Face Hub        Model and dataset       Discover and download
                          platform                models

  Inference Providers     Hosted inference        Call models over an API
                          services                

  Transformers.js         JavaScript model        Run supported models in
                          library                 JS

  Ollama                  Local model runtime and Run local LLMs and call
                          API server              them from Node.js
  -----------------------------------------------------------------------

These tools can complement one another. Hugging Face can host model
repositories, while Transformers.js or another runtime can execute
compatible model files.

## 15. Practical learning roadmap

Study these topics in order:

1.  Hugging Face Hub and model repositories.
2.  Model IDs and model cards.
3.  Model tasks and pipeline tags.
4.  Model weights, tokenizers, and inference.
5.  Access tokens and permissions.
6.  Inference Providers and hosted API calls.
7.  Transformers.js pipelines.
8.  Local model compatibility and ONNX.
9.  Embeddings and feature extraction.
10. RAG with embeddings and a vector database such as Qdrant.
11. Integrating inference into an Express backend.
12. Model evaluation, deployment, cost, and latency.

## 16. Useful official links

-   Hugging Face Hub: https://huggingface.co/
-   Models: https://huggingface.co/models
-   Datasets: https://huggingface.co/datasets
-   Access tokens: https://huggingface.co/settings/tokens
-   Inference Providers:
    https://huggingface.co/docs/inference-providers/
-   Transformers.js: https://huggingface.co/docs/transformers.js/
-   Hugging Face JavaScript libraries:
    https://huggingface.co/docs/huggingface.js/
-   Billing: https://huggingface.co/settings/billing

------------------------------------------------------------------------

## Quick revision

-   Hugging Face is a platform/ecosystem, not a single model.
-   A model ID is the exact repository path, usually
    `publisher/model-name`.
-   A token authenticates your application; it does not automatically
    make every model or hosted inference request free.
-   Inference means running a trained model to produce a result.
-   Hosted inference runs on a provider's infrastructure.
-   Transformers.js runs supported models in JavaScript environments.
-   Model compatibility, task support, license, and provider
    availability must be checked separately.
-   A sentiment-analysis model classifies sentiment; it is not
    automatically a chatbot.
-   Never expose your Hugging Face token in frontend code or public
    repositories.
