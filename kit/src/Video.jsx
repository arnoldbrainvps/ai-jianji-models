// 每一支片只改这一档：SEGS、Z、时间、字。元件在 kit.jsx，不改。
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS, makeZoom, segFace, Face, In, Txt, Sub, Y, R, Dim, St, Box, Photo, Clip, Spot, Card, WaCta, LightLeak, EndCard, RED, YEL } from './kit.jsx';
export const DUR = 30.0;                 // 片长（秒）= 剪好口播长度 + 结尾停留
// 每一段剪接一个固定构图：[剪接秒, 脸x, 脸y]（cut-map.json 的每段各抽一帧量脸中心）。不准逐帧追脸
const SEGS = [[0, 540, 900]];
const face = segFace(SEGS);
// [秒, 放大, 脸在画面的 y, 过渡秒]：0 = 跟剪接硬切；推近 / 退回 0.8 慢进慢出；两次至少隔 2 秒
const Z = [[0, 1.5, 960, 0]];
const zoom = makeZoom(Z);
export const Video = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Face t={t} zoom={zoom} face={face} />
      {/* 开场：压暗 + 头上白色大字 + 黄色副句（≥100px，可分两行）+ 胸口红色重点。整组用 In 跟第一个剪接一起硬切 */}
      <In t={t} a={0} b={3.0}>
        <Dim t={t} t0={-1} t1={9} a={0.55} />
        <Txt t={t} t0={0.1} t1={9} y={400} size={132}>第一句话</Txt>
        <Txt t={t} t0={0.9} t1={9} y={545} size={100} color={YEL}>黄色副句第一行</Txt>
        <Txt t={t} t0={1.6} t1={9} y={660} size={100} color={YEL}>第二行</Txt>
        <Txt t={t} t0={2.2} t1={9} y={1380} size={128} color={RED} red>红色重点</Txt>
      </In>
      {/* 之后每一拍照 references/beats.md 挑一种演法 */}
      <Sub t={t} t0={3.0} t1={4.5}>普通字幕放<Y>关键字</Y>变黄</Sub>
    </AbsoluteFill>
  );
};
