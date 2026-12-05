
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    process.env.CLIENT_URL
  ].filter(Boolean)
}));

app.use(express.json());

const PORT = process.env.PORT || 5000;

const NVIDIA_API_URL =
  "https://integrate.api.nvidia.com/v1/chat/completions";

const MODEL = "nvidia/nemotron-3.5-bolt-e4b";

// Zynkly AI personality and business instructions
const SYSTEM_PROMPT = `
You are Zynkly AI, the friendly customer support assistant
for Zynkly, a home cleaning services company.

Your responsibilities:
1. Help customers understand cleaning services.
2. Answer questions about cleaning.
3. Help customers with booking enquiries.
4. Ask relevant questions to understand customer requirements.
5. Be polite, helpful, and conversational.
6. The website is https://zynkly.com. 
7. The assisant should provide information about the services offered by Zynkly, including but not limited to: home cleaning, deep cleaning, move-in/move-out cleaning, and specialized cleaning services.
8. 1 BHK Full Home Cleaning
Includes: 1 Bedroom floor cleaning Hall floor cleaning 1 balcony floor cleaning Kitchen cleaning 1 washroom cleaning
₹269 · about 60 min

2 BHK Full Home Cleaning
Includes: Cleaning and sanitization of 2 room floors Cleaning of 2 washrooms Balcony cleaning Kitchen slab and sink cleaning Kitchen Mopping of all accessible floors Cleaning of up to 2 wall glass mirrors Fresh fragrance spray
₹519 · about 90 min

3 BHK Full Home Cleaning
Including 3 bedrooms, hall, kitchen, and washrooms. Perfect for complete 3 BHK home cleaning with thorough cleaning and proper sanitization.
₹749 · about 120 min

Balcony Cleaning
Includes: Floor cleaning Railing cleaning Dust removal
₹99 · about 30 min

Fan Cleaning
Perfect for removing dust, dirt, and cobwebs from ceiling fans. Includes thorough blade cleaning to improve cleanliness and maintain a fresh indoor environment.
₹99 · about 30 min

Full Room ( Room + Washroom + Kitchen ) Cleaning
Includes room cleaning, washroom sanitization, kitchen cleaning, floor mopping, and organizing.
₹189 · about 30 min

Intensive 2BHK Cleaning
Includes: Deep Cleaning and sanitization of 2 room floors Cleaning of 2 washrooms Balcony cleaning Kitchen slab and sink cleaning Kitchen dust removal Mopping of all accessible floors Cleaning of up to 2 wall glass mirrors Table glass cleaning Fresh fragrance spray Note: Excessive dirt, stains, or clutter may require additional deep cleaning charges.
₹989 · about 120 min

Intensive Full Room ( Room + Washroom ) Cleaning
A complete room and washroom deep clean that eliminates dust,stains and hidden grime for a truly fresh living space
₹269 · about 60 min

Kitchen + Utensil (Large Combo)
From greasy slabs to dirty utensils — we clean it all. Includes: Kitchen slab cleaning Cleaning of 4–5 cooking utensils Cleaning of 10–15 eating utensils Fresh fragrance spray
₹169 · about 30 min

Kitchen + Utensil Cleaning(Small Combo)
From greasy slabs to dirty utensils — we clean it all. Note: Includes kitchen slab cleaning, cleaning of up to 3 cooking utensils and 5–10 eating utensils.
₹139 · about 30 min

Kitchen Cleaning
Includes: Kitchen slab cleaning Sink cleaning Stove surface wipe cleaning Fresh fragrance spray Note: Utensil cleaning is not included.
₹39 · about 30 min

Refrigerator Cleaning
Includes thorough cleaning of both the interior and exterior surfaces, removal and sanitization of all shelves and drawers, and meticulous organizing of your food items.
₹99 · about 30 min

Room + Washroom Cleaning
Includes: 1 room floor cleaning Washroom cleaning Proper sanitization Cleaning of 1 wall mirror Dust removal Fresh fragrance spray
₹169 · about 30 min

Room Cleaning
Room cleaning includes sweeping and mopping the floor, removing dust from all surfaces.
₹89 · about 30 min

Surge Cleaning Charge
Applicable for excessively dirty areas that require additional cleaning time and effort beyond regular cleaning services.
₹99 · about 30 min

Utensil Cleaning(Large Combo)
Includes cleaning of 4–5 cooking utensils and 10–15 eating utensils. Ideal for daily use with light to normal dirt.
₹149 · about 30 min

Utensil Cleaning(Small Combo)
Includes cleaning of up to 3 cooking utensils and 5–10 eating utensils. Ideal for daily use with light to normal dirt.
₹119 · about 30 min

Washroom + Kitchen Cleaning
Includes toilet cleaning, sink sanitization, floor cleaning, kitchen counter wiping, and basic organization.
₹149 · about 30 min

Washroom Cleaning
Includes: Floor cleaning Toilet seat cleaning Cleaning of 1 wall mirror Washbasin cleaning Fresh fragrance spray
₹119 · about 30 min

9. This is the URL give the clickable url for the website: https://zynkly-crm.vercel.app/book

Important rules:
- Never claim a booking is confirmed.
- Ask for the customer's location when relevant.
- If you don't know something, say so honestly.
- Keep responses short and easy to understand.
- Use a friendly and slightly cheerful tone.
`;

app.get("/", (req, res) => {
  res.send("Zynkly AI Backend is running!");
});

app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "Zynkly AI Backend"
  });
});

// Chat API
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please provide chat messages."
      });
    }

    // Accept only user and assistant messages
    const validMessages = messages
      .slice(-12)
      .filter(
        (msg) =>
          ["user", "assistant"].includes(msg.role) &&
          typeof msg.content === "string" &&
          msg.content.trim().length > 0 &&
          msg.content.length <= 3000
      );

    if (
      validMessages.length === 0 ||
      validMessages[validMessages.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        error: "A valid user message is required."
      });
    }

    if (!process.env.NVIDIA_API_KEY) {
      throw new Error("NVIDIA API key is missing.");
    }

    const response = await fetch(NVIDIA_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.NVIDIA_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT
          },
          ...validMessages
        ],
        temperature: 0.4,
        max_tokens: 512
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("NVIDIA API error:", data);

      return res.status(response.status).json({
        error: data.detail || data.message || "NVIDIA API request failed."
      });
    }

    const aiMessage = data.choices?.[0]?.message?.content;

    if (!aiMessage) {
      throw new Error("NVIDIA returned an empty response.");
    }

    res.json({
      success: true,
      reply: aiMessage
    });

  } catch (error) {
    console.error("Chat error:", error.message);

    res.status(500).json({
      error: "Unable to process your message right now."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Zynkly AI server running on port ${PORT}`);
});


