import { compareCodePoints } from './diagnostics.js';
import type { LoadedArtifact } from './model.js';
import type { Edge } from './relationships.js';
import { extractEdges } from './relationships.js';
import { defaultSpecVersion, type SerializationVersion, type SpecVersion } from './contract.js';

export interface GraphNode {
  id: string;
  type: string;
  title: string;
  status: string;
  path: string;
  digest: string;
}

export interface ProductGraph {
  serializationVersion?: SerializationVersion;
  specVersion?: SpecVersion;
  nodes: GraphNode[];
  edges: Edge[];
  nodeById: Map<string, GraphNode>;
  outgoing: Map<string, Edge[]>;
  incoming: Map<string, Edge[]>;
}

function compareEdges(a: Edge, b: Edge): number {
  return (
    compareCodePoints(a.from, b.from) ||
    compareCodePoints(a.kind, b.kind) ||
    compareCodePoints(a.to, b.to)
  );
}

/**
 * Compile the product graph from loaded artifacts. Purely derived, deterministic:
 * nodes sorted by ID, edges by from/kind/to, reverse indexes computed, never authored.
 */
export function compileGraph(
  artifacts: LoadedArtifact[],
  version: SerializationVersion = artifacts[0]?.serializationVersion ?? 'v1alpha1',
  specVersion: SpecVersion = artifacts[0]?.specVersion ?? defaultSpecVersion(version),
): ProductGraph {
  const nodes: GraphNode[] = [];
  const edges: Edge[] = [];

  for (const artifact of artifacts) {
    if (!artifact.id || !artifact.type) continue;
    nodes.push({
      id: artifact.id,
      type: artifact.type,
      title: artifact.title ?? '',
      status: artifact.status ?? '',
      path: artifact.file,
      digest: artifact.digest,
    });
    edges.push(...extractEdges(artifact.id, artifact.type, artifact.frontmatter, version));
  }

  nodes.sort((a, b) => compareCodePoints(a.id, b.id));
  edges.sort(compareEdges);

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, Edge[]>();
  const incoming = new Map<string, Edge[]>();
  for (const edge of edges) {
    outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]);
    incoming.set(edge.to, [...(incoming.get(edge.to) ?? []), edge]);
  }

  return {
    nodes,
    edges,
    nodeById,
    outgoing,
    incoming,
    serializationVersion: version,
    specVersion,
  };
}

/** Derived view: the domain terms defined in a bounded context (owns-terms is never authored). */
export function ownedTerms(graph: ProductGraph, boundedContextId: string): string[] {
  return (graph.incoming.get(boundedContextId) ?? [])
    .filter((e) => e.kind === 'defined-in')
    .map((e) => e.from);
}
