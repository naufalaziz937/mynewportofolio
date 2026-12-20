// @vitest-environment jsdom
import { createElement } from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { expect, it, vi, afterEach } from "vitest";
import Message from "../src/components/Message";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("preserves a note after a server failure and clears it on successful retry", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Please retry" }),
    })
    .mockResolvedValueOnce({ ok: true });
  vi.stubGlobal("fetch", send);
  render(createElement(Message, { guest: true }));
  const note = screen.getByLabelText("Public note") as HTMLTextAreaElement;
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Reader" },
  });
  fireEvent.change(note, { target: { value: "My note" } });
  fireEvent.click(screen.getByText("Post note"));
  await screen.findByText("Please retry");
  expect(note.value).toBe("My note");
  fireEvent.click(screen.getByText("Post note"));
  await waitFor(() => expect(note.value).toBe(""));
  expect(send).toHaveBeenCalledTimes(2);
});
