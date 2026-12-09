
const TelegramBotModule = require("node-telegram-bot-api");
const TelegramBot = TelegramBotModule.default || TelegramBotModule;

async function registerLiveAgent(app) {
  // Load the ESM-only Gemini SDK from CommonJS.
  const { GoogleGenAI, Type } = await import("@google/genai");

  const {
    GEMINI_API_KEY,
    TELEGRAM_BOT_TOKEN,
    TELEGRAM_AGENT_CHAT_ID,
    TELEGRAM_AGENT_USER_IDS = "",
  } = process.env;

  if (
    !GEMINI_API_KEY ||
    !TELEGRAM_BOT_TOKEN ||
    !TELEGRAM_AGENT_CHAT_ID
  ) {
    throw new Error(
      "Missing Gemini or Telegram environment variables"
    );
  }

  const ai = new GoogleGenAI({
    apiKey: GEMINI_API_KEY,
  });

  const telegram = new TelegramBot(
    TELEGRAM_BOT_TOKEN,
    { polling: true }
  );

  telegram.on("polling_error", (error) => {
    console.error("Telegram polling error:", error.message);
  });

  const agentChatId = String(TELEGRAM_AGENT_CHAT_ID);

  const allowedAgents = new Set(
    TELEGRAM_AGENT_USER_IDS
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean)
  );

  // Demo storage; sessions are lost on server restart.
  const sessions = new Map();

  const escalationTool = {
    functionDeclarations: [
      {
        name: "escalate_to_human",
        description:
          "Escalate when a customer explicitly requests a human, " +
          "has a billing or cancellation dispute, or is deeply dissatisfied.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            reason: {
              type: Type.STRING,
              description: "Short reason for handoff",
            },
            urgency: {
              type: Type.STRING,
              enum: ["low", "medium", "high"],
            },
          },
          required: ["reason", "urgency"],
        },
      },
    ],
  };

  function getSession(sessionId) {
    if (!sessions.has(sessionId)) {
      const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: {
          systemInstruction:
            "You are a helpful customer support chatbot. " +
            "Answer clearly and never invent company-specific facts. " +
            "If the customer explicitly asks for a human, has a billing " +
            "or cancellation dispute, or is deeply dissatisfied, " +
            "call escalate_to_human immediately.",
          tools: [escalationTool],
        },
      });

      sessions.set(sessionId, {
        chat,
        isHumanHandling: false,
        pendingMessages: [],
      });
    }

    return sessions.get(sessionId);
  }

  function isAuthorizedAgent(msg) {
    return (
      String(msg.chat.id) === agentChatId &&
      allowedAgents.has(String(msg.from?.id))
    );
  }

  // 1. Website chat endpoint
  app.post("/api/live-agent/chat", async (req, res) => {
    const { sessionId, message } = req.body ?? {};

    if (
      typeof sessionId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,100}$/.test(sessionId) ||
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 4000
    ) {
      return res.status(400).json({
        error: "Valid sessionId and message are required",
      });
    }

    const session = getSession(sessionId);
    const userMessage = message.trim();

    try {
      if (session.isHumanHandling) {
        await telegram.sendMessage(
          agentChatId,
          `Customer reply\nSession: ${sessionId}\n${userMessage}`
        );

        return res.json({
          status: "agent_mode",
          text: "Your message has been sent to the live support team.",
        });
      }

      const response = await session.chat.sendMessage({
        message: userMessage,
      });

      const call = response.functionCalls?.find(
        (item) => item.name === "escalate_to_human"
      );

      if (call) {
        const { reason, urgency } = call.args ?? {};

        await telegram.sendMessage(
          agentChatId,
          [
            "NEW LIVE SUPPORT REQUEST",
            `Session: ${sessionId}`,
            `Priority: ${urgency ?? "medium"}`,
            `Reason: ${reason ?? "Customer needs assistance"}`,
            `Last message: ${userMessage}`,
            "",
            `Reply: /reply ${sessionId} Your message here`,
            `Resolve: /resolve ${sessionId}`,
          ].join("\n")
        );

        session.isHumanHandling = true;

        return res.json({
          status: "escalated",
          text: "I am connecting you with a live support representative. Please hold on.",
        });
      }

      return res.json({
        status: "ai_replied",
        text: response.text || "Please try asking your question again.",
      });
    } catch (error) {
      console.error("Live-agent chat error:", error);

      return res.status(500).json({
        error: "Chat service error",
      });
    }
  });

  // 2. Agent replies through Telegram
  telegram.onText(
    /^\/reply(?:@\w+)?\s+(\S+)\s+([\s\S]+)$/,
    async (msg, match) => {
      if (!isAuthorizedAgent(msg)) return;

      const targetSessionId = match[1];
      const agentText = match[2].trim();
      const session = sessions.get(targetSessionId);

      if (!session || !session.isHumanHandling) {
        await telegram.sendMessage(
          agentChatId,
          "Session not found or not assigned to a human agent."
        );
        return;
      }

      session.pendingMessages.push(agentText);

      await telegram.sendMessage(
        agentChatId,
        `Reply queued for website session ${targetSessionId}.`
      );
    }
  );

  // 3. Resolve a session and return it to AI
  telegram.onText(
    /^\/resolve(?:@\w+)?\s+(\S+)$/,
    async (msg, match) => {
      if (!isAuthorizedAgent(msg)) return;

      const session = sessions.get(match[1]);

      if (!session) {
        await telegram.sendMessage(
          agentChatId,
          "Session not found."
        );
        return;
      }

      session.isHumanHandling = false;

      await telegram.sendMessage(
        agentChatId,
        `Session ${match[1]} returned to Gemini AI.`
      );
    }
  );

  // 4. Website polls for agent replies
  app.get("/api/live-agent/poll/:sessionId", (req, res) => {
    const sessionId = req.params.sessionId;

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(sessionId)) {
      return res.status(400).json({
        error: "Invalid session ID",
      });
    }

    const session = sessions.get(sessionId);

    if (!session) {
      return res.json({
        status: "not_found",
        newReply: null,
        replies: [],
      });
    }

    const replies = session.pendingMessages.splice(0);

    return res.json({
      status: session.isHumanHandling ? "agent_mode" : "ai_mode",
      newReply: replies[0] ?? null,
      replies,
    });
  });

  console.log("Gemini live-agent routes registered");
}

module.exports = { registerLiveAgent };
