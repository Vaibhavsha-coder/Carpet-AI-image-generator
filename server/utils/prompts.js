const KEEP_CARPET =
  "Keep the carpet's pattern, colors, and texture exactly the same as the input image. Photorealistic, high quality.";

export const categories = {
  livingRoom: {
    label: "Modern living room",
    prompt: `Place this carpet in a bright modern living room with a grey sofa and a wooden coffee table. ${KEEP_CARPET}`,
  },
  bedroom: {
    label: "Cozy bedroom",
    prompt: `Place this carpet under the bed in a cozy bedroom with warm lighting. ${KEEP_CARPET}`,
  },
  hotelLobby: {
    label: "Luxury hotel lobby",
    prompt: `Show this carpet in a luxury hotel lobby with marble walls and chandeliers. ${KEEP_CARPET}`,
  },
  closeUp: {
    label: "Close-up texture",
    prompt: `Create a close-up macro photo of this carpet showing fiber and weave detail. ${KEEP_CARPET}`,
  },
  topView: {
    label: "Top view (flat lay)",
    prompt: `Show this carpet from a perfect top-down view on a clean hardwood floor. ${KEEP_CARPET}`,
  },
};