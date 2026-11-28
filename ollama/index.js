import express from "express";
import ollama from "ollama";

const app = express();

app.use(express.json());

 const response = await ollama.chat({
    model:"qwen2.5:3b",
    messages:[{
        role:"user",
        content:"waht is ollama"
    }]

 })

 console.log(response.message.content)
app.listen(3000, () => {
    console.log("Server running on port 3000");
});