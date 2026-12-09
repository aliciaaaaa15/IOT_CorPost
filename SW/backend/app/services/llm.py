"""Minimal LLM client: the only place that knows the provider.

Speaks the OpenAI-style chat-completions protocol. To change provider, change
this function only. The model gets no tools, so the worst a prompt injection can
do is change the text it returns (the output is validated by the caller).
"""

import json

import httpx

from app.core import config


class LLMError(Exception):
    """The LLM call failed or returned something that is not JSON."""


def generate_json(system_prompt: str, user_content: str) -> dict:
    if not (config.LLM_API_URL and config.LLM_API_KEY and config.LLM_MODEL):
        raise LLMError("LLM is not configured.")

    try:
        response = httpx.post(
            config.LLM_API_URL,
            headers={"Authorization": f"Bearer {config.LLM_API_KEY}"},
            json={
                "model": config.LLM_MODEL,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_content},
                ],
                "temperature": 0.3,
                # reasoning models (gpt-oss) spend part of the budget thinking
                "max_completion_tokens": 2048,
                "reasoning_effort": "low",
                "response_format": {"type": "json_object"},
            },
            timeout=config.LLM_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        return json.loads(response.json()["choices"][0]["message"]["content"])
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as exc:
        # no response body in the message: it may echo the prompt
        raise LLMError(f"LLM call failed ({type(exc).__name__}).") from exc
