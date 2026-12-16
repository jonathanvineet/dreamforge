import { BufferAttribute, BufferGeometry, Color, Group, Matrix4, Mesh, Vector3, type MeshStandardMaterial } from "three";
import { strFromU8, unzipSync } from "three/addons/libs/fflate.module.js";

const MILLIMETERS = new Map([["micron", 0.001], ["millimeter", 1], ["centimeter", 10], ["inch", 25.4], ["foot", 304.8], ["meter", 1000]]);
const PRODUCTION = "http://schemas.microsoft.com/3dmanufacturing/production/2015/06";
const MAX_XML_BYTES = 128 * 1024 * 1024;
const MAX_TRIANGLES = 2_000_000;

function children(element: Element | undefined, name: string) {
  return Array.from(element?.children ?? []).filter((child) => child.localName === name);
}

function numericAttribute(element: Element, key: string) {
  const value = element.getAttribute(key);
  const number = Number(value);
  if (!value?.trim() || !Number.isFinite(number)) throw new Error("Invalid 3MF geometry");
  return number;
}

type Palette = Map<string | null, (Color | undefined)[]>;

function fileColor(value: unknown) {
  return typeof value === "string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value) ? new Color(value.slice(0, 7)) : undefined;
}

function palettesFrom(resources: Element | undefined): Palette {
  return new Map([
    ...children(resources, "basematerials").map((group) => [group.getAttribute("id"), children(group, "base").map((base) => fileColor(base.getAttribute("displaycolor")))] as const),
    ...children(resources, "colorgroup").map((group) => [group.getAttribute("id"), children(group, "color").map((color) => fileColor(color.getAttribute("color")))] as const),
  ]);
}

type PatchVertex = { position: Vector3; normal: Vector3 };
type Patch = [PatchVertex, PatchVertex, PatchVertex];

function midpoint(a: PatchVertex, b: PatchVertex): PatchVertex {
  return { position: a.position.clone().lerp(b.position, 0.5), normal: a.normal.clone().lerp(b.normal, 0.5).normalize() };
}

function painting(code: string, face: Patch, limit: number) {
  if (code.length > 4096 || !/^[0-9a-f]+$/i.test(code)) return [];
  let cursor = code.length - 1;
  const patches: { vertices: Patch; slot: number }[] = [];
  function read(vertices: Patch, depth: number): boolean {
    if (cursor < 0 || depth > 24 || patches.length >= limit) return false;
    const tag = parseInt(code[cursor--], 16);
    const count = tag & 3;
    const pivot = tag >> 2;
    if (count === 0) {
      let slot = pivot;
      if (pivot === 3) {
        if (cursor < 0) return false;
        const extension = parseInt(code[cursor--], 16);
        if (extension === 15 && cursor < 0) return false;
        slot = extension === 15 ? 18 + parseInt(code[cursor--], 16) : extension + 3;
      }
      patches.push({ vertices, slot });
      return true;
    }
    if ((count === 3 && pivot !== 0) || pivot > 2) return false;
    const a = vertices[pivot], b = vertices[(pivot + 1) % 3], c = vertices[(pivot + 2) % 3];
    const bc = midpoint(b, c);
    const ab = midpoint(a, b);
    const ca = midpoint(c, a);
    // The paint stream traverses the children in reverse order, starting at the rightmost nibble.
    const split: Patch[] = count === 1 ? [[a, b, bc], [bc, c, a]]
      : count === 2 ? [[a, ab, ca], [ab, b, ca], [b, c, ca]]
        : [[a, ab, ca], [ab, b, bc], [bc, c, ca], [ab, bc, ca]];
    return split.reverse().every((child) => read(child, depth + 1));
  }
  return read(face, 0) && cursor < 0 ? patches : [];
}

function geometryFromMesh(mesh: Element, object: Element, palettes: Palette, filament: (Color | undefined)[], fallback?: Color) {
  const [vertices] = children(mesh, "vertices");
  const [triangles] = children(mesh, "triangles");
  const vertexNodes = children(vertices, "vertex");
  const faces = children(triangles, "triangle");
  if (!vertexNodes.length || !faces.length || faces.length > MAX_TRIANGLES) throw new Error("Invalid 3MF mesh");

  const positions = new Float32Array(vertexNodes.length * 3);
  vertexNodes.forEach((vertex, i) => {
    positions.set([numericAttribute(vertex, "x"), numericAttribute(vertex, "y"), numericAttribute(vertex, "z")], i * 3);
  });
  const indices = new Uint32Array(faces.length * 3);
  faces.forEach((face, i) => {
    const indicesForFace = [numericAttribute(face, "v1"), numericAttribute(face, "v2"), numericAttribute(face, "v3")];
    if (indicesForFace.some((index) => !Number.isInteger(index) || index < 0 || index >= vertexNodes.length)) {
      throw new Error("Invalid 3MF triangle");
    }
    indices.set(indicesForFace, i * 3);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  const defaultPalette = palettes.get(object.getAttribute("pid"));
  const defaultIndex = Number(object.getAttribute("pindex") ?? 0);
  fallback = defaultPalette?.[defaultIndex] ?? fallback;
  const usesPaint = (face: Element) => filament.length > 0 && !!face.getAttribute("paint_color");
  if (!fallback && !faces.some((face) => palettes.has(face.getAttribute("pid")) || usesPaint(face))) return geometry;

  const neutral = fallback ?? new Color(0xb7bac2);
  // Preserve shared-vertex shading, then allow a different colour for each face corner.
  const painted = geometry.toNonIndexed();
  geometry.dispose();
  const positionsOut = painted.getAttribute("position");
  const normalsOut = painted.getAttribute("normal");
  const colors = new Float32Array(indices.length * 3);
  const extraPositions: number[] = [], extraNormals: number[] = [], extraColors: number[] = [];
  faces.forEach((face, i) => {
    const firstVertex = i * 3;
    if (usesPaint(face)) {
      const input = [0, 1, 2].map((offset) => ({
        position: new Vector3().fromBufferAttribute(positionsOut, firstVertex + offset),
        normal: new Vector3().fromBufferAttribute(normalsOut, firstVertex + offset),
      })) as Patch;
      const remaining = MAX_TRIANGLES - faces.length - extraPositions.length / 9;
      const patches = painting(face.getAttribute("paint_color")!, input, Math.min(remaining + 1, 512));
      if (patches.length) {
        patches.forEach(({ vertices, slot }, index) => {
          const colour = filament[slot - 1] ?? neutral;
          vertices.forEach(({ position, normal }, corner) => {
            const vertex = firstVertex + corner;
            if (index === 0) {
              positionsOut.setXYZ(vertex, position.x, position.y, position.z);
              normalsOut.setXYZ(vertex, normal.x, normal.y, normal.z);
              colour.toArray(colors, vertex * 3);
            } else {
              extraPositions.push(position.x, position.y, position.z);
              extraNormals.push(normal.x, normal.y, normal.z);
              extraColors.push(colour.r, colour.g, colour.b);
            }
          });
        });
        return;
      }
    }
    const palette = palettes.get(face.getAttribute("pid")) ?? defaultPalette;
    const first = Number(face.getAttribute("p1") ?? defaultIndex);
    const indices = [first, Number(face.getAttribute("p2") ?? first), Number(face.getAttribute("p3") ?? first)];
    indices.forEach((index, vertex) => (palette?.[index] ?? neutral).toArray(colors, (i * 3 + vertex) * 3));
  });
  function addPatches(base: ArrayLike<number>, extras: number[]) {
    const result = new Float32Array(base.length + extras.length);
    result.set(base);
    result.set(extras, base.length);
    return new BufferAttribute(result, 3);
  }
  if (extraPositions.length) {
    painted.setAttribute("position", addPatches(positionsOut.array, extraPositions));
    painted.setAttribute("normal", addPatches(normalsOut.array, extraNormals));
  }
  painted.setAttribute("color", extraColors.length ? addPatches(colors, extraColors) : new BufferAttribute(colors, 3));
  return painted;
}

function applyTransform(group: Group, transform: string | null) {
  if (!transform?.trim()) return;
  const t = transform.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || t.some((value) => !Number.isFinite(value))) throw new Error("Invalid 3MF transform");
  // 3MF stores row-vector transforms. Keep the full affine transform, including any shear.
  group.matrix.copy(new Matrix4().set(
    t[0], t[3], t[6], t[9],
    t[1], t[4], t[7], t[10],
    t[2], t[5], t[8], t[11],
    0, 0, 0, 1,
  ));
  group.matrixAutoUpdate = false;
}

/** Read the build geometry of core 3MF files and projects with models in separate package parts. */
export function parse3mfPreview(buffer: ArrayBuffer, material: MeshStandardMaterial) {
  const settingsPath = "Metadata/project_settings.config";
  const assignmentsPath = "Metadata/model_settings.config";
  let bytes = 0;
  const archive = unzipSync(new Uint8Array(buffer), { filter: ({ name, originalSize, size, compression }) => {
    if (!["_rels/.rels", settingsPath, assignmentsPath].includes(name) && !name.toLowerCase().endsWith(".model")) return false;
    bytes += Math.max(originalSize, compression === 0 ? size : 0);
    if (bytes > MAX_XML_BYTES) throw new Error("3MF preview is too large");
    return true;
  } });
  const parser = new DOMParser();
  function readXml(path: string, rootName: string) {
    const entry = archive[path];
    if (!entry || !ArrayBuffer.isView(entry)) throw new Error("Missing 3MF package part");
    const root = parser.parseFromString(strFromU8(entry), "application/xml").documentElement;
    if (root.localName !== rootName || root.querySelector("parsererror")) throw new Error("Invalid 3MF XML");
    return root;
  }

  const packagePath = (path: string) => decodeURIComponent(path).replace(/^\/+/, "");
  const relationships = readXml("_rels/.rels", "Relationships");
  const main = children(relationships, "Relationship").find((rel) => rel.getAttribute("Type")?.endsWith("/3dmodel"));
  const rootPath = packagePath(main?.getAttribute("Target") ?? "");
  const parts = new Map<string, { root: Element; objects: Map<string | null, Element>; palettes: Palette }>();
  function modelPart(path: string) {
    const cached = parts.get(path);
    if (cached) return cached;
    const root = readXml(path, "model");
    const [resources] = children(root, "resources");
    const part = { root, palettes: palettesFrom(resources), objects: new Map(children(resources, "object").map((object) => [object.getAttribute("id"), object])) };
    parts.set(path, part);
    return part;
  }

  let filament: (Color | undefined)[] = [];
  const assignments = new Map<string | null, Element>();
  try {
    if (archive[settingsPath]) {
      const settings = JSON.parse(strFromU8(archive[settingsPath]));
      if (Array.isArray(settings.filament_colour)) filament = settings.filament_colour.map(fileColor);
    }
    if (archive[assignmentsPath]) {
      for (const object of children(readXml(assignmentsPath, "config"), "object")) assignments.set(object.getAttribute("id"), object);
    }
  } catch { /* Optional slicer metadata can be missing or use a different format. */ }

  function filamentFor(element: Element | undefined) {
    const extruder = children(element, "metadata").find((entry) => entry.getAttribute("key") === "extruder");
    return filament[Number(extruder?.getAttribute("value")) - 1];
  }

  const geometries = new Map<Element, Map<string, BufferGeometry>>();
  const colored = material.clone();
  colored.color.set(0xffffff);
  colored.vertexColors = true;
  let triangles = 0;
  let references = 0;
  function instantiate(reference: Element, containingPart: string, depth: number, assignment?: Element, inherited?: Color): Group {
    if (++references > 10_000 || depth > 32) throw new Error("3MF assembly is too complex to preview");
    const partPath = reference.getAttributeNS(PRODUCTION, "path");
    const path = partPath ? packagePath(partPath) : containingPart;
    const part = modelPart(path);
    const object = part.objects.get(reference.getAttribute("objectid"));
    if (!object) throw new Error("Missing 3MF object");

    const group = new Group();
    const [mesh] = children(object, "mesh");
    const [components] = children(object, "components");
    if (mesh) {
      const colorKey = inherited?.getHexString() ?? "";
      const variants = geometries.get(mesh) ?? new Map<string, BufferGeometry>();
      let geometry = variants.get(colorKey);
      if (!geometry) {
        geometry = geometryFromMesh(mesh, object, part.palettes, filament, inherited);
        variants.set(colorKey, geometry);
        geometries.set(mesh, variants);
      }
      triangles += (geometry.index?.count ?? geometry.getAttribute("position").count) / 3;
      if (triangles > MAX_TRIANGLES) throw new Error("3MF preview is too complex");
      group.add(new Mesh(geometry, geometry.hasAttribute("color") ? colored : material));
    } else {
      for (const component of children(components, "component")) {
        const settings = children(assignment, "part").find((item) => item.getAttribute("id") === component.getAttribute("objectid"));
        group.add(instantiate(component, path, depth + 1, undefined, filamentFor(settings) ?? inherited));
      }
    }
    applyTransform(group, reference.getAttribute("transform"));
    return group;
  }

  const root = modelPart(rootPath).root;
  const [build] = children(root, "build");
  const model = new Group();
  const unit = root.getAttribute("unit") ?? "millimeter";
  model.scale.setScalar(MILLIMETERS.get(unit) ?? 1);
  const dispose = () => {
    geometries.forEach((variants) => variants.forEach((geometry) => geometry.dispose()));
    colored.dispose();
  };
  try {
    for (const item of children(build, "item")) {
      const assignment = assignments.get(item.getAttribute("objectid"));
      model.add(instantiate(item, rootPath, 0, assignment, filamentFor(assignment)));
    }
    if (!triangles) throw new Error("This 3MF contains no build geometry");
    return { model, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
