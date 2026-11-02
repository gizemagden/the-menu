import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, menuApi } from "./api";

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("menuApi", () => {
  it("lists menu items from /api/v1/menuItems/getMenuItems", async () => {
    const items = [
      { _id: "1", name: "soup", description: "hot soup", type: "starter", price: "5" },
    ];
    const fetchMock = mockFetch(200, items);

    await expect(menuApi.list()).resolves.toEqual(items);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/menuItems/getMenuItems",
      expect.any(Object),
    );
  });

  it("throws ApiError with the server message on failure", async () => {
    mockFetch(400, { message: "All fields are required." });

    const error = await menuApi
      .create({ name: "", description: "", type: "", price: "" })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: "All fields are required." });
  });
});
