import { json, redirect } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";
import { Form, useActionData } from "@remix-run/react";
import { useState } from "react";
import { AGE_RANGES, LEARNING_MODES } from "~/types";
import type { AgeRange, LearningMode } from "~/types";
import { setChildProfile } from "~/session.server";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const age = parseInt(formData.get("age") as string);
  const sessionLength = parseInt(formData.get("sessionLength") as string);
  const blockedTopics = (formData.get("blockedTopics") as string)
    .split(",")
    .map(t => t.trim())
    .filter(Boolean);
  const selectedModes = formData.getAll("modes") as LearningMode[];

  if (!age || age < 3 || age > 11) {
    return json({ error: "Please enter a valid age between 3 and 11" }, { status: 400 });
  }

  if (selectedModes.length === 0) {
    return json({ error: "Please select at least one learning mode" }, { status: 400 });
  }

  let ageRange: AgeRange;
  if (age >= 3 && age <= 5) {
    ageRange = "3-5";
  } else if (age >= 6 && age <= 8) {
    ageRange = "6-8";
  } else {
    ageRange = "9-11";
  }

  const profile = {
    age,
    ageRange,
    sessionLength: sessionLength || 15,
    blockedTopics,
    selectedModes,
  };

  const cookie = await setChildProfile(request, profile);

  return redirect("/play", {
    headers: {
      "Set-Cookie": cookie,
    },
  });
}

export default function Setup() {
  const actionData = useActionData<typeof action>();
  const [age, setAge] = useState<number>(5);
  const [selectedModes, setSelectedModes] = useState<LearningMode[]>(["image-explorer"]);

  const ageRange: AgeRange = age >= 3 && age <= 5 ? "3-5" : age >= 6 && age <= 8 ? "6-8" : "9-11";
  const availableModes = LEARNING_MODES.filter(mode => mode.ageRange.includes(ageRange));

  const toggleMode = (mode: LearningMode) => {
    setSelectedModes(prev =>
      prev.includes(mode)
        ? prev.filter(m => m !== mode)
        : [...prev, mode]
    );
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: "800px", margin: "0 auto" }}>
        <h1>Welcome to chAIld</h1>
        <p style={{ fontSize: "1.1rem", marginBottom: "2rem", color: "#666" }}>
          Let's set up a personalized learning experience for your child
        </p>

        <Form method="post">
          <div className="form-group">
            <label className="label" htmlFor="age">
              Child's Age
            </label>
            <input
              type="number"
              id="age"
              name="age"
              min="3"
              max="11"
              className="input"
              value={age}
              onChange={(e) => setAge(parseInt(e.target.value) || 3)}
              required
            />
            <p style={{ marginTop: "0.5rem", fontSize: "0.9rem", color: "#666" }}>
              {AGE_RANGES.find(r => r.value === ageRange)?.description}
            </p>
          </div>

          <div className="form-group">
            <label className="label" htmlFor="sessionLength">
              Session Length (minutes)
            </label>
            <select id="sessionLength" name="sessionLength" className="select" defaultValue="15">
              <option value="5">5 minutes</option>
              <option value="10">10 minutes</option>
              <option value="15">15 minutes</option>
              <option value="20">20 minutes</option>
              <option value="30">30 minutes</option>
            </select>
          </div>

          <div className="form-group">
            <label className="label">
              Learning Modes
            </label>
            <p style={{ marginBottom: "1rem", fontSize: "0.9rem", color: "#666" }}>
              Select the activities your child will explore
            </p>
            <div className="learning-mode-grid">
              {availableModes.map((mode) => (
                <div
                  key={mode.value}
                  className={`mode-card ${selectedModes.includes(mode.value) ? "active" : ""}`}
                  onClick={() => toggleMode(mode.value)}
                >
                  <h3>{mode.label}</h3>
                  <p>{mode.description}</p>
                  <input
                    type="checkbox"
                    name="modes"
                    value={mode.value}
                    checked={selectedModes.includes(mode.value)}
                    onChange={() => {}}
                    style={{ display: "none" }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="label" htmlFor="blockedTopics">
              Blocked Topics (optional)
            </label>
            <input
              type="text"
              id="blockedTopics"
              name="blockedTopics"
              className="input"
              placeholder="e.g., scary animals, death (comma-separated)"
            />
            <p style={{ marginTop: "0.5rem", fontSize: "0.9rem", color: "#666" }}>
              Topics you'd prefer not to discuss
            </p>
          </div>

          {actionData?.error && (
            <div style={{
              background: "#fee",
              color: "#c33",
              padding: "1rem",
              borderRadius: "8px",
              marginBottom: "1rem"
            }}>
              {actionData.error}
            </div>
          )}

          <button type="submit" className="button" style={{ width: "100%", marginTop: "1rem" }}>
            Start Learning Adventure
          </button>
        </Form>
      </div>
    </div>
  );
}
