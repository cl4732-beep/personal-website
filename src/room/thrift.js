// Less work for the same picture. Three's own light code works out every lamp for every
// pixel, also the ones that are switched off, and looks up shadows on sides that face away.
import { ShaderChunk } from 'three';

const NAME = 'lights_fragment_begin';

/** Skip a light that is off, and a surface that is turned away from it. The sums are unchanged. */
export function thrift() {
  let s = ShaderChunk[NAME];
  if (s.includes('THRIFT')) return;
  const faces = `#ifdef USE_CLEARCOAT
		bool faces = true;
		#else
		bool faces = dot( geometryNormal, directLight.direction ) > 0.0;
		#endif`;
  for (const [light, info] of [
    [
      'pointLight',
      'getPointLightInfo( pointLight, geometryPosition, directLight );',
    ],
    [
      'spotLight',
      'getSpotLightInfo( spotLight, geometryPosition, directLight );',
    ],
    [
      'directionalLight',
      'getDirectionalLightInfo( directionalLight, directLight );',
    ],
  ]) {
    const from = s.indexOf(info),
      call =
        'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
      to = s.indexOf(call, from);
    // another version of three may be written differently: then nothing is changed
    if (from < 0 || to < 0) return;
    s =
      s.slice(0, from) +
      `if ( ${light}.color.r + ${light}.color.g + ${light}.color.b > 0.0 ) {
		${info}
		${faces}
		if ( faces && directLight.visible ) {` +
      s.slice(from + info.length, to) +
      call +
      ' } }' +
      s.slice(to + call.length);
  }
  ShaderChunk[NAME] = '// THRIFT\n' + s;
}
