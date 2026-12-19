import { registerRoot, Composition } from 'remotion';
import { Video, DUR } from './Video.jsx';
import { FPS } from './kit.jsx';
registerRoot(() => <Composition id="Video" component={Video} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(DUR * FPS)} />);
