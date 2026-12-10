export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { headline, captions, duration, aspect } = req.body;
  const J2V_URL = "https://api.json2video.com/v2/movies";

  const resolutionMap = {
    "9:16": "instagram-story",
    "1:1": "square",
    "16:9": "full-hd",
    "4:5": "custom"
  };

  const payload = {
    resolution: resolutionMap[aspect] || "instagram-story",
    ...(aspect === "4:5" ? { width: 1080, height: 1350 } : {}),
    scenes: [
      {
        duration: Math.min(60, Math.max(5, Number(duration) || 15)),
        "background-color": "#080a0f",
        elements: [
          {
            type: "text",
            text: (headline || "TRUCKIES VORTEX").toUpperCase(),
            style: "001",
            position: "center",
            settings: {
              "font-size": "90px",
              color: "#f59e0b"
            }
          },
          ...(captions
            ? [
                {
                  type: "text",
                  text: captions,
                  style: "003",
                  position: "bottom",
                  start: 1
                }
              ]
            : [])
        ]
      }
    ]
  };

  try {
    const createRes = await fetch(J2V_URL, {
      method: "POST",
      headers: {
        "x-api-key": process.env.JSON2VIDEO_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const createData = await createRes.json();
    if (!createRes.ok) {
      return res.status(createRes.status).json({ error: createData.message || "JSON2Video error" });
    }

    const projectId = createData.project;

    while (true) {
      await new Promise((r) => setTimeout(r, 4000));
      const statusRes = await fetch(`${J2V_URL}?project=${projectId}`, {
        headers: { "x-api-key": process.env.JSON2VIDEO_API_KEY }
      });
      const { movie } = await statusRes.json();

      if (movie.status === "done") {
        return res.status(200).json({ videoUrl: movie.url });
      }
      if (movie.status === "error") {
        return res.status(500).json({ error: movie.message });
      }
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
