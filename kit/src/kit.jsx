// 干净口播元件库。改参数，不改元件。
import { AbsoluteFill, OffthreadVideo, Img, Sequence, staticFile, interpolate, spring, Easing, continueRender, delayRender } from 'remotion';
export const FPS = 30;
export const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const fnt = new FontFace('SHS', `url(${staticFile('fonts/SHSerif-Heavy.ttf')})`);
const fh = delayRender('font'); fnt.load().then((f) => { document.fonts.add(f); continueRender(fh); });

export const RED = '#E3262B', YEL = '#F5D846', WHITE = '#fff';
export const SHADOW = '0 5px 0 rgba(0,0,0,.45), 0 0 18px rgba(0,0,0,.55), 0 0 3px rgba(0,0,0,.8)';
export const REDSHADOW = '0 6px 0 rgba(0,0,0,.35), 0 0 22px rgba(0,0,0,.6), 0 8px 18px rgba(0,0,0,.45)';   // 重点大字不加描边，只靠压暗 + 柔影
export const VIDEO = 'cut.mp4';   // 剪好的口播，放 public/

// ---- 他的脸：推近表 ----
// 镜头不准逐帧追脸（每 0.2 秒跳一次 = 抖）。每一段剪接一个固定构图，段内让他自己在画面里动。
// SEGS = [[剪接秒, 脸x, 脸y], ...]：每段抽一帧量脸中心（或取该段中位数）；segFace(SEGS) 给 Face/Card 用
export const segFace = (SEGS) => (t) => { let r = SEGS[0]; for (const x of SEGS) if (t >= x[0] - 1e-6) r = x; return [r[1], r[2]]; };
// Z = [[秒, 放大倍数, 脸放到画面第几 px 高, 过渡秒], ...]
// 过渡秒 0（或不写）= 跟剪接一起硬切；推近 / 退回用 0.8 = 慢进慢出。两次变化至少隔 2 秒
const EIO = Easing.bezier(0.45, 0, 0.25, 1);
export const makeZoom = (Z) => (t) => {
  let i = 0; for (let j = 0; j < Z.length; j++) if (t >= Z[j][0]) i = j;
  const cur = Z[i], prev = Z[Math.max(0, i - 1)], d = cur[3] || 0;
  const k = d ? EIO(Math.min(1, Math.max(0, (t - cur[0]) / d))) : 1;
  return [prev[1] + (cur[1] - prev[1]) * k, prev[2] + (cur[2] - prev[2]) * k];
};
// face = [x,y] 或 segFace(SEGS)。位移夹住，画面永远盖满，他走到边上也不露黑边
export const Face = ({ t, zoom, face, blur = 0 }) => {
  const [S, ty] = zoom(t); const [fx, fy] = typeof face === 'function' ? face(t) : face;
  const X = Math.min(0, Math.max(1080 - S * 1080, 540 - S * fx)), Yy = Math.min(0, Math.max(1920 - S * 1920, ty - S * fy));
  return (
    <AbsoluteFill style={{ overflow: 'hidden', filter: blur ? `blur(${blur}px) brightness(.8)` : undefined }}>
      <div style={{ position: 'absolute', width: 1080, height: 1920, transformOrigin: '0 0', transform: `translate(${X}px,${Yy}px) scale(${S})` }}>
        <OffthreadVideo src={staticFile(VIDEO)} muted style={{ width: 1080, height: 1920 }} />
      </div>
    </AbsoluteFill>
  );
};
// 只在 [a,b) 之间存在：包住某一格画面的字 / 贴纸，跟剪接一起硬切。不包 = 淡出拖进下一格 = 重影
export const In = ({ t, a, b, children }) => (t >= a && t < b ? <>{children}</> : null);
// 推到房间里某个真实物件
export const PushTo = ({ t, t0, t1, face, to, toScreenX = 520 }) => {
  if (t < t0 || t >= t1) return null;
  const k = interpolate(t, [t0, t0 + 0.54], [0, 1], { ...cl, easing: Easing.inOut(Easing.cubic) });
  const S = 1.55 + (to.scale - 1.55) * k + interpolate(t, [t0 + 0.54, t1], [0, 0.25], cl);
  const px = face[0] + (to.x - face[0]) * k, py = face[1] + (to.y - face[1]) * k, ty = 900 + 80 * k;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: 1080, height: 1920, transformOrigin: '0 0', transform: `translate(${toScreenX - S * px}px,${ty - S * py}px) scale(${S})` }}>
        <OffthreadVideo src={staticFile(VIDEO)} muted style={{ width: 1080, height: 1920 }} />
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 52% 50%, rgba(0,0,0,0) 25%, rgba(0,0,0,${0.75 * k}) 85%)` }} />
    </AbsoluteFill>
  );
};
// 小圆角卡（她缩进卡里继续讲）
export const Card = ({ t, t0, x, y, w, h, face }) => {
  if (typeof face === 'function') face = face(t);
  const sp = spring({ frame: (t - t0) * FPS, fps: FPS, config: { damping: 14, stiffness: 160 } });
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 28, overflow: 'hidden', boxShadow: '0 14px 40px rgba(0,0,0,.35)',
      border: '6px solid #fff', transform: `scale(${0.6 + 0.4 * sp})`, opacity: sp }}>
      <div style={{ position: 'absolute', width: 1080, height: 1920, left: -face[0] + w / 2, top: -(face[1] - h * 0.42) }}>
        <OffthreadVideo src={staticFile(VIDEO)} muted style={{ width: 1080, height: 1920 }} />
      </div>
    </div>
  );
};

// ---- 字 ----
export const pop = (t, t0, stiff = 230) => spring({ frame: (t - t0) * FPS, fps: FPS, config: { damping: 11, stiffness: stiff, mass: 0.6 } });
// 弹出大字。red = 红字（柔影，不描边）。vertical = 直排
export const Txt = ({ t, t0, t1, x = 540, y, size, color = WHITE, children, red, from = 1.35, vertical, style }) => {
  if (t < t0 - 0.01 || t > t1 + 0.25) return null;
  const sp = pop(t, t0); const k = interpolate((t - t0) * FPS, [0, 3], [0, 1], cl);
  const out = interpolate(t, [t1, t1 + 0.2], [0, 1], cl);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${from - (from - 1) * sp})`, opacity: k * (1 - out),
      filter: `blur(${(1 - k) * 6 + out * 8}px)`, fontFamily: 'SHS', fontSize: size, color, whiteSpace: vertical ? 'normal' : 'nowrap', lineHeight: vertical ? 1.02 : 1.1,
      textShadow: red ? REDSHADOW : SHADOW, writingMode: vertical ? 'vertical-rl' : undefined, textAlign: 'center', ...style }}>{children}</div>
  );
};
// 普通字幕：胸口高度，绝不进最下面 20%（y 最多 ~1500）
export const Sub = ({ t, t0, t1, children, y = 1290, size = 84 }) => {
  if (t < t0 - 0.01 || t > t1) return null;
  const k = interpolate(t, [t0, t0 + 0.12], [0, 1], cl);
  const o = interpolate(t, [t1 - 0.1, t1], [1, 0], cl);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontFamily: 'SHS', fontSize: size, color: WHITE, textShadow: SHADOW,
      opacity: k * o, transform: `translateY(${(1 - k) * 18}px)`, filter: `blur(${(1 - k) * 5}px)` }}>{children}</div>
  );
};
export const Y = ({ children }) => <span style={{ color: YEL }}>{children}</span>;
export const R = ({ children }) => <span style={{ color: RED }}>{children}</span>;
// 一个字一个字出现（直排用）：chars 每个字的出声秒数
export const Chars = ({ t, text, times, t1, x, y0, step = 140, size = 132, color = WHITE }) =>
  text.split('').map((c, i) => <Txt key={i} t={t} t0={times[i]} t1={t1} x={x} y={y0 + i * step} size={size} color={color}>{c}</Txt>);
// 金色标签框
export const Box = ({ t, t0, t1, x, y, children, color = WHITE, size = 116 }) => {
  if (t < t0 - 0.01 || t > t1 + 0.2) return null;
  const sp = pop(t, t0, 200); const out = interpolate(t, [t1, t1 + 0.2], [0, 1], cl);
  return <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${(0.5 + 0.5 * sp) * (1 - out)})`, background: 'rgba(214,170,60,.82)',
    border: '4px solid rgba(255,255,255,.9)', borderRadius: 14, padding: '8px 30px', whiteSpace: 'nowrap', fontFamily: 'SHS', fontSize: size, color, textShadow: '0 3px 6px rgba(0,0,0,.4)' }}>{children}</div>;
};
// 贴纸（public/el/<n>.png）：0.12 秒放大到位，不回弹、不浮动（弹簧 + 浮动看起来像大小在跳）。
// 要它跟某一格一起消失，用 In 包住；单独放才靠 t1 缩小离场
export const St = ({ t, n, t0, t1 = 999, x, y, s, rot = 0 }) => {
  if (t < t0 - 0.01 || t > t1 + 0.2) return null;
  const k = interpolate(t, [t0, t0 + 0.12], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) }); const out = interpolate(t, [t1, t1 + 0.2], [0, 1], cl);
  return <Img src={staticFile(`el/${n}.png`)} style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, opacity: k * (1 - out),
    transform: `scale(${(0.6 + 0.4 * k) * (1 - out)}) rotate(${rot}deg)`, filter: 'drop-shadow(0 8px 12px rgba(0,0,0,.4))' }} />;
};
// 四周压暗（重点句）
export const Dim = ({ t, t0, t1, a = 0.4 }) => {
  const v = interpolate(t, [t0, t0 + 0.12, t1, t1 + 0.15], [0, a, a, 0], cl);
  return v > 0 ? <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, rgba(0,0,0,${v * 0.5}) 30%, rgba(0,0,0,${v * 1.6}) 100%)` }} /> : null;
};
// 整面照片 / 生活画面，慢慢推，跟剪接一起硬切进（cut=false 才 0.18 秒淡入）
export const Photo = ({ t, src, t0, t1, from = 1.0, to = 1.12, ox = '50%', oy = '50%', dark = 0, cut = true }) => {
  if (t < t0 || t >= t1) return null;
  const s = interpolate(t, [t0, t1], [from, to], cl);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', opacity: cut ? 1 : interpolate(t, [t0, t0 + 0.18], [0, 1], cl) }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${s})`, transformOrigin: `${ox} ${oy}` }} />
      {dark ? <AbsoluteFill style={{ background: `rgba(0,0,0,${dark})` }} /> : null}
    </AbsoluteFill>
  );
};
// 整面影片 B-roll（硬切进）。from = 从素材第几秒开始。每个镜头要对得上他当下讲的那个词
export const Clip = ({ t, src, t0, t1, from = 0, z0 = 1.0, z1 = 1.08, ox = '50%', oy = '50%' }) => {
  if (t < t0 || t >= t1) return null;
  const s = interpolate(t, [t0, t1], [z0, z1], cl);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Sequence from={Math.round(t0 * FPS)} layout="none">
        <OffthreadVideo src={staticFile(src)} startFrom={Math.round(from * FPS)} muted
          style={{ width: 1080, height: 1920, objectFit: 'cover', transform: `scale(${s})`, transformOrigin: `${ox} ${oy}` }} />
      </Sequence>
    </AbsoluteFill>
  );
};
// 品牌聚光灯：老板自己的产品画面（影片或照片），讲到品牌那一刻开灯（2 帧亮 1 帧回闪）、四周压暗、
// 往标志推近 1.03→1.45（0.9 秒慢进慢出）、光圈收小锁住标。x/y = 标志在画面的比例位置
export const Spot = ({ t, src, t0, t1, at, x, y, video = true }) => {
  if (t < t0 || t >= t1) return null;
  const push = EIO(Math.min(1, Math.max(0, (t - at - 0.05) / 0.9)));
  const sc = 1.03 + 0.42 * push;
  const fr = (t - at) * FPS; const lamp = fr < 0 ? 0 : fr < 2 ? fr / 2 : fr < 3 ? 0.7 : 1;
  const lock = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (t - at - 0.15) / 0.6)));
  const pr = 520 - 190 * lock, dark = 0.82 * lamp, cx = x * 100, cy = y * 100;
  const st = { width: 1080, height: 1920, objectFit: 'cover', transform: `scale(${sc})`, transformOrigin: `${cx}% ${cy}%` };
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {video ? <Sequence from={Math.round(t0 * FPS)} layout="none"><OffthreadVideo src={staticFile(src)} muted style={st} /></Sequence> : <Img src={staticFile(src)} style={st} />}
      <AbsoluteFill style={{ background: `radial-gradient(${pr * 1.2}px ${pr * 1.35}px at ${cx}% ${cy}%, rgba(14,12,10,0) 30%, rgba(14,12,10,${(dark * 0.3).toFixed(3)}) 48%, rgba(14,12,10,${(dark * 0.7).toFixed(3)}) 66%, rgba(14,12,10,${dark.toFixed(3)}) 100%)` }} />
      <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: lamp, background: `radial-gradient(${pr}px ${pr * 1.1}px at ${cx}% ${cy}%, rgba(255,238,212,0.22) 0%, rgba(255,238,212,0.1) 50%, rgba(255,238,212,0) 80%)` }} />
    </AbsoluteFill>
  );
};
// 图解标签：引线从字拉到点；hot = 红色闪
export const Label = ({ t, t0, t1, lx, ly, px, py, text, hot }) => {
  if (t < t0 - 0.01 || t > t1) return null;
  const k = interpolate(t, [t0, t0 + 0.2], [0, 1], cl); const sp = pop(t, t0, 200);
  const pulse = hot ? 1 + 0.25 * Math.abs(Math.sin((t - t0) * 5)) : 1;
  const c = hot ? RED : '#333';
  return (
    <>
      <svg style={{ position: 'absolute', left: 0, top: 0 }} width={1080} height={1920}>
        <line x1={lx} y1={ly} x2={lx + (px - lx) * k} y2={ly + (py - ly) * k} stroke={c} strokeWidth={5} />
        <circle cx={px} cy={py} r={12 * k * pulse} fill={c} />
        {hot && <circle cx={px} cy={py} r={34 * k * pulse} fill="none" stroke={c} strokeWidth={4} opacity={0.6} />}
      </svg>
      <div style={{ position: 'absolute', left: lx, top: ly, transform: `translate(${lx < 540 ? '-100%' : '0'},-50%) scale(${sp})`, padding: '0 14px',
        fontFamily: 'SHS', fontSize: hot ? 66 : 54, color: c }}>{text}</div>
    </>
  );
};
// 暖色漏光（接结尾卡）
export const LightLeak = ({ t, t0 }) => t > t0 ? <AbsoluteFill style={{ background: 'radial-gradient(circle at 30% 70%, rgba(255,170,90,.95), rgba(255,120,40,.6) 40%, rgba(255,230,200,0) 75%)',
  opacity: interpolate(t, [t0, t0 + 0.6, t0 + 1.2], [0, 1, 0], cl), mixBlendMode: 'screen' }} /> : null;
export const EndCard = ({ t, t0, src = 'img/endcard.png' }) => t >= t0 ? <AbsoluteFill style={{ opacity: interpolate(t, [t0 - 0.2, t0 + 0.4], [0, 1], cl) }}>
  <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></AbsoluteFill> : null;

// 结尾 WhatsApp CTA：背景模糊压暗，对话框从下面弹上来，他讲到哪里气泡打到哪里，绿色按钮弹跳飞进，他缩在左上小卡继续讲。
// num / name 只用老板给的；没给号码就用占位并在交片时讲。ask = 气泡里的字（照他讲的意思）；typeFrom/typeTo = 他讲那句的秒数
export const WaCta = ({ t, t0, typeFrom, typeTo, ask, name, num, avatar = '', reply = '', btn = 'WhatsApp 联系我们', face, audioEnd = 999 }) => {
  if (t < t0) return null;
  const win = spring({ frame: (t - t0) * FPS, fps: FPS, config: { damping: 9, stiffness: 120, mass: 0.8 } });
  const bt = spring({ frame: (t - t0 - 0.44) * FPS, fps: FPS, config: { damping: 7, stiffness: 140, mass: 0.7 } });
  const shown = ask.split('').filter((_, i) => t >= typeFrom + i * (typeTo - typeFrom) / ask.length).join('');
  const typing = t > t0 + 0.55 && t < typeFrom, sent = t > typeTo + 0.1, rt = typeTo + 0.7;
  const rp = spring({ frame: (t - rt) * FPS, fps: FPS, config: { damping: 10, stiffness: 160 } });
  const pulse = t > typeFrom + 0.7 ? 1 + 0.04 * Math.sin((t - typeFrom) * 7) : 1;
  return (
    <>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${0.35 * Math.min(1, (t - t0) / 0.3)})` }} />
      <div style={{ position: 'absolute', left: 90, top: 530, width: 900, height: 800, borderRadius: 40, overflow: 'hidden', background: '#efe7dd',
        boxShadow: '0 30px 80px rgba(0,0,0,.5)', transform: `translateY(${(1 - win) * 500}px) scale(${0.7 + 0.3 * win})`, opacity: Math.min(1, win * 2), transformOrigin: '50% 100%' }}>
        <div style={{ height: 150, background: '#075E54', display: 'flex', alignItems: 'center', padding: '0 34px', gap: 26 }}>
          <div style={{ width: 96, height: 96, borderRadius: 48, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Arial', fontWeight: 900, fontSize: 34, color: '#2a8a4a' }}>{avatar}</div>
          <div style={{ fontFamily: 'Arial, SHS', color: '#fff' }}>
            <div style={{ fontSize: 50, fontWeight: 700 }}>{name}</div>
            <div style={{ fontSize: 32, opacity: 0.85 }}>{typing ? '正在输入…' : num}</div>
          </div>
        </div>
        {t >= typeFrom && <div style={{ position: 'absolute', right: 34, top: 210, maxWidth: 640, background: '#d9fdd3', borderRadius: '30px 6px 30px 30px', padding: '26px 32px 18px',
          fontFamily: 'SHS', fontSize: 58, lineHeight: 1.3, color: '#111', boxShadow: '0 4px 10px rgba(0,0,0,.12)' }}>
          {shown}<span style={{ opacity: sent ? 0 : (Math.floor(t * 4) % 2) }}>|</span>
          <div style={{ textAlign: 'right', fontFamily: 'Arial', fontSize: 28, color: sent ? '#34B7F1' : '#999', marginTop: 6 }}>✓✓</div>
        </div>}
        {typing && <div style={{ position: 'absolute', right: 34, top: 210, background: '#d9fdd3', borderRadius: 30, padding: '24px 34px', display: 'flex', gap: 14 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ width: 22, height: 22, borderRadius: 11, background: '#5a8f62', transform: `translateY(${Math.sin(t * 12 - i) * 8}px)` }} />)}</div>}
        {reply && t > rt && <div style={{ position: 'absolute', left: 34, top: 560, background: '#fff', borderRadius: '6px 30px 30px 30px', padding: '24px 32px', fontFamily: 'SHS', fontSize: 56,
          color: '#111', boxShadow: '0 4px 10px rgba(0,0,0,.12)', transform: `scale(${rp})`, transformOrigin: 'left top' }}>{reply}</div>}
      </div>
      {face && t < audioEnd + 0.2 && <Card t={t} t0={t0} x={50} y={90} w={290} h={380} face={face} />}
      <div style={{ position: 'absolute', left: 540, top: 1450, transform: `translate(-50%,-50%) translateY(${(1 - bt) * 420}px) scale(${(0.6 + 0.4 * bt) * pulse}) rotate(${(1 - bt) * -8}deg)`,
        opacity: Math.min(1, bt * 2), background: '#25D366', borderRadius: 80, padding: '26px 60px 26px 40px', display: 'flex', alignItems: 'center', gap: 22,
        boxShadow: '0 16px 40px rgba(37,211,102,.45), 0 6px 0 #1a9e4b', whiteSpace: 'nowrap' }}>
        <svg width={76} height={76} viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#fff" />
          <path d="M16 6.5a9.5 9.5 0 0 0-8.2 14.3L6.5 25.5l4.8-1.3A9.5 9.5 0 1 0 16 6.5z" fill="#25D366" />
          <path d="M12.3 11.2c.3-.6.6-.6.9-.6h.6c.2 0 .5 0 .7.6l.9 2.1c.1.3 0 .6-.2.8l-.6.7c-.2.2-.2.4 0 .7.6 1 1.7 2.1 2.9 2.7.3.1.5.1.7-.1l.7-.8c.2-.3.5-.3.8-.2l2 .9c.3.2.5.3.5.5 0 .9-.6 1.8-1.5 2.1-1 .3-2.6.1-4.6-1.2-1.9-1.2-3.2-3-3.6-4-.6-1.4-.4-2.6.1-3.2z" fill="#fff" /></svg>
        <span style={{ fontFamily: 'SHS', fontSize: 64, color: '#fff', textShadow: '0 3px 0 rgba(0,0,0,.18)' }}>{btn}</span>
      </div>
    </>
  );
};
