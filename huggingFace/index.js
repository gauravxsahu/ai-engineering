import express from "express"
import {InferenceClient} from "@huggingface/inference"
import dotenv from "dotenv"
dotenv.config()
const app =express()
const hf = new InferenceClient(process.env.HF_TOKEN)

async function chat(){
    const response = await hf.chatCompletion({
        model: "deepseek-ai/DeepSeek-V3-0324",
        messages: [
            {
                role: "user",
                content: "Explain what RAG is in AI engineering."
            }
        ],
        max_tokens: 500
    })

    console.log(response)
}


chat()

app.listen(3000,()=>{
    console.log("server running on port 3000")
})


//free credit nahi hai