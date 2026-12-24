import { block, disc, placed, poly } from "./draw";
import type { IconShape, TopicIcon } from "./shapes";

const card = placed([12, 11.7], -12);

export const topicShapes: Record<TopicIcon, IconShape> = {
  contract: {
    face:
      "M3 1.8H12.6V7.4H18.2V11.4A5.6 5.6 0 0 0 13.3 20.2L14 22.2H3Z" +
      block(5.8, 9.6, 12, 11.4) +
      block(5.8, 13.6, 10, 15.4),
    shade: poly([12.6, 1.8], [18.2, 7.4], [12.6, 7.4]),
    accent: disc(17.8, 17, 4.2),
  },
  payment: {
    face:
      poly(
        ...(
          [
            [-7.8, -7.2],
            [9.5, -7.2],
            [9.5, -4.5],
            [-9.5, -4.5],
            [-9.5, -5.5],
          ] as const
        ).map(card),
      ) +
      poly(
        ...(
          [
            [-9.5, -2.4],
            [9.5, -2.4],
            [9.5, 5.6],
            [-9.5, 5.6],
          ] as const
        ).map(card),
      ) +
      poly(
        ...(
          [
            [-7.6, -0.9],
            [-0.6, -0.9],
            [-0.6, 3.75],
            [-7.6, 3.75],
          ] as const
        ).map(card),
      ),
    shade: poly(
      ...(
        [
          [-9.5, 5.4],
          [9.5, 5.4],
          [8.4, 7.8],
          [-8.4, 7.8],
        ] as const
      ).map(card),
    ),
    accent: poly(
      ...(
        [
          [-6.3, 0.4],
          [-1.9, 0.4],
          [-1.9, 2.45],
          [-6.3, 2.45],
        ] as const
      ).map(card),
    ),
  },
  meetings: {
    face: disc(6.2, 5.4, 3.5) + "M1.6 16V14.6A4.6 4.6 0 0 1 10.8 14.6V16Z",
    shade: disc(17.8, 5.4, 3.5) + "M13.2 16V14.6A4.6 4.6 0 0 1 22.4 14.6V16Z",
    accent: "M1.6 17.4H22.4V20H14V22.2H10V20H1.6Z",
  },
  // A clock set into a speech block: an answer that comes quickly.
  reply: {
    face: "M1.8 1.8H18.8V17H14.6V22L9.2 17H1.8Z" + disc(10.3, 9.4, 6.1),
    shade: poly([18.8, 1.8], [22.2, 4.4], [22.2, 19.6], [18.8, 17]),
    accent: "M9.25 4.9H11.35V8.8L14.9 10.85L13.85 12.65L9.25 10Z",
  },
  remote: {
    face: "M3.2 4.4H6.6V6.8H5.6V14.4H18.4V6.8H17.4V4.4H20.8V16.8H3.2Z",
    shade: poly([1.5, 18.1], [22.5, 18.1], [20.4, 21.7], [3.6, 21.7]),
    accent: "M12 13.1L8.6 8A4.1 4.1 0 1 1 15.4 8Z" + disc(12, 5.7, 1.3),
  },
};
