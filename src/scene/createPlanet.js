import {
  AdditiveBlending, BackSide, Mesh, RepeatWrapping, ShaderMaterial, SphereGeometry,
  SRGBColorSpace, TextureLoader,
} from 'three';

const vertexShader = `
  varying vec2 texCoord;
  varying vec3 world;
  varying vec3 norm;
  void main() {
    texCoord = uv;
    world = (modelMatrix * vec4(position, 1.)).xyz;
    norm = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }`;

const surfaceShader = `
  varying vec2 texCoord;
  varying vec3 world;
  varying vec3 norm;
  uniform sampler2D day;
  uniform sampler2D night;
  uniform sampler2D clouds;
  uniform bool showClouds;
  uniform bool grid;
  uniform vec3 sun;

  void main() {
    vec3 n = normalize(norm);
    vec3 eye = normalize(cameraPosition - world);
    float light = dot(n, sun);
    float noon = smoothstep(-0.15, 0.23, light);
    float rim = 1. - max(dot(eye, n), 0.);
    vec3 base = texture2D(day, texCoord).rgb;
    float ocean = smoothstep(0.001, 0.014, base.b - base.r);
    float glint = pow(max(dot(reflect(-sun, n), eye), 0.), 46.);
    vec3 water = mix(vec3(.006,.038,.115), vec3(.015,.12,.32), min(1.,base.b * 5.));
    base = mix(base * 1.26, water + vec3(.42,.56,.73)*glint, ocean * .86);
    float cover = 0.;
    if (showClouds) {
      cover = texture2D(clouds, texCoord).r;
      float shadow = texture2D(clouds, texCoord + vec2(-.0015,.001)).r;
      base *= 1. - .62 * shadow;
      base = mix(base, vec3(1.32), smoothstep(.035, .97, cover));
    }
    vec3 lit = base * (.14 + 1.24 * sqrt(max(0.,light))) * noon;
    float lamps = texture2D(night, texCoord).r;
    vec3 dark = vec3(.0014,.003,.009) + .012 * base;
    dark += vec3(1.9,.83,.25) * lamps * (1. - .7 * cover);
    vec3 color = lit + dark * (1. - noon);
    float scatter = smoothstep(-.42,.55,light);
    color += vec3(.05,.25,.62) * pow(rim, 2.9) * (.09 + scatter);
    color += vec3(.54,.84,1.) * pow(rim, 9.) * scatter;
    if (grid) {
      vec2 cell = texCoord * vec2(24.,12.);
      vec2 d = abs(fract(cell - .5) - .5) / max(fwidth(cell), vec2(.001));
      color = mix(color * .5, vec3(.12,.54,.4), 1.-smoothstep(.15,.85,min(d.x,d.y)));
    }
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const atmosphereShader = `
  varying vec3 world;
  varying vec3 norm;
  uniform vec3 sun;
  void main() {
    vec3 eye = normalize(cameraPosition - world);
    vec3 n = normalize(norm);
    float altitude = max(0.,length(cross(eye,world)) - 1.);
    float day = smoothstep(-.48,.38,dot(sun, normalize(n-eye*dot(eye,n))));
    float a = .64*exp(-altitude*125.) + .2*exp(-altitude*32.);
    gl_FragColor = vec4(mix(vec3(.09,.35,.96),vec3(.36,.74,1.),exp(-altitude*90.)), a*(day+.09));
    #include <colorspace_fragment>
  }`;

export async function createPlanet(sun, compact) {
  const loader = new TextureLoader();
  const suffix = compact ? '-2k' : '';
  const [day, night, clouds] = await Promise.all(['earth' + suffix, 'night' + suffix, 'clouds'].map(name =>
    loader.loadAsync(import.meta.env.BASE_URL + 'maps/' + name + '.webp')));
  day.colorSpace = SRGBColorSpace;
  for (const texture of [day, night, clouds]) texture.wrapS = RepeatWrapping;
  const uniforms = {
    sun: { value: sun }, day: { value: day }, night: { value: night }, clouds: { value: clouds },
    grid: { value: false }, showClouds: { value: true },
  };
  const geometry = new SphereGeometry(1, 144, 96);
  const globe = new Mesh(geometry, new ShaderMaterial({
    uniforms, vertexShader, fragmentShader: surfaceShader,
  }));
  const air = new Mesh(geometry, new ShaderMaterial({
    uniforms: { sun: uniforms.sun }, vertexShader, fragmentShader: atmosphereShader,
    transparent: true, blending: AdditiveBlending, side: BackSide, depthWrite: false,
  }));
  air.scale.setScalar(1.16);
  globe.add(air);
  return {
    globe,
    update(state) {
      globe.rotation.y = state.rotation;
      uniforms.showClouds.value = state.layers.clouds;
      uniforms.grid.value = state.layers.wire;
      air.visible = !state.layers.wire;
    },
  };
}
