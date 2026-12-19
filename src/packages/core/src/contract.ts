/** Serialization selects semantics as well as document shape. */
export type SerializationVersion = 'v1alpha1' | 'v1alpha2';

/**
 * The PDaC specification version. Several specification versions can share one serialization
 * (0.3.0 and 0.5.0 both use v1alpha2), so the serialization alone does not fix the semantics:
 * a tool supporting several versions selects and reports the pair (spec/configuration.md).
 */
export type SpecVersion = '0.2.0' | '0.3.0' | '0.5.0';

export const specVersions: readonly SpecVersion[] = ['0.2.0', '0.3.0', '0.5.0'];

/** The specification/serialization pair a run applies. */
export interface ContractPair {
  specification: SpecVersion;
  serialization: SerializationVersion;
}

/** The serialization a specification version uses. */
export function serializationOf(spec: SpecVersion): SerializationVersion {
  return spec === '0.2.0' ? 'v1alpha1' : 'v1alpha2';
}

/**
 * The specification version applied when none is selected explicitly: the pair the serialization
 * meant before 0.5.0 existed, so selecting nothing never migrates a repository's semantics.
 */
export function defaultSpecVersion(serialization: SerializationVersion): SpecVersion {
  return serialization === 'v1alpha2' ? '0.3.0' : '0.2.0';
}

/**
 * RFC 0182 (spec 0.5.0): the PRODUCT103 and PRODUCT105-PRODUCT107 warning populations contain
 * active artifacts only. Earlier versions keep their released populations.
 */
export function knowledgeWarningsCoverActiveOnly(spec: SpecVersion | undefined): boolean {
  return spec === '0.5.0';
}
