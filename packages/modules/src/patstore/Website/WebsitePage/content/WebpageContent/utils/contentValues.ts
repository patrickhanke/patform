import {
	LanguageValue,
	WebpageStructuredContainerSchema,
	WebpageStructuredFieldSchema,
	WebpageStructuredLinkValue,
	WebpageStructuredNodeMap,
	WebpageStructuredSchemaKey,
	WebpageStructuredSchemaNode,
	WebpageStructuredValueEntry
} from "@repo/types";

const FIELD_TYPES = new Set<WebpageStructuredFieldSchema["type"]>([
	"text",
	"richtext",
	"image",
	"link",
	"collection",
	"file"
]);

export const isFieldNode = (
	node: WebpageStructuredSchemaNode
): node is WebpageStructuredFieldSchema =>
	FIELD_TYPES.has(node.type as WebpageStructuredFieldSchema["type"]);

export const isContainerNode = (
	node: WebpageStructuredSchemaNode
): node is WebpageStructuredContainerSchema =>
	!isFieldNode(node) &&
	"content" in node &&
	node.content !== null &&
	typeof node.content === "object" &&
	!Array.isArray(node.content);

const buildPath = (prefix: string, key: string) =>
	prefix ? `${prefix}.${key}` : key;

export const getCollectionFieldSchema = (
	node: WebpageStructuredFieldSchema
): WebpageStructuredNodeMap | undefined => {
	if (node.type !== "collection") {
		return undefined;
	}

	return node.fields ?? node.content;
};

export const getCollectionItems = (
	value: unknown
): Record<string, unknown>[] => {
	if (!Array.isArray(value)) {
		return [];
	}

	return value.filter(
		(item): item is Record<string, unknown> =>
			!!item && typeof item === "object" && !Array.isArray(item)
	);
};

export const getEmptyFieldValue = (
	node: WebpageStructuredFieldSchema
): unknown => {
	switch (node.type) {
		case "link":
			return { text: "", href: "" } satisfies WebpageStructuredLinkValue;
		case "collection":
			return [];
		default:
			return "";
	}
};

export const getDefaultFieldValue = (
	node: WebpageStructuredFieldSchema
): unknown => {
	if (node.default !== undefined) {
		return node.default;
	}

	return getEmptyFieldValue(node);
};

export const buildCollectionItem = (
	fields: WebpageStructuredNodeMap
): Record<string, unknown> => {
	const item: Record<string, unknown> = {};

	for (const [key, node] of Object.entries(fields)) {
		if (!isFieldNode(node) || node.type === "collection") {
			continue;
		}

		item[key] = getDefaultFieldValue(node);
	}

	return item;
};

export const entriesToMap = (
	entries: WebpageStructuredValueEntry[]
): Map<string, unknown> =>
	new Map(entries.map(({ path, value }) => [path, value]));

/** Language prefix on a stored path (`de.home.title`), including an older regional tag. */
const LOCALE_PATH = /^(?:de|en)(?:-[A-Za-z]{2})?\./;

const collectSchemaDefaults = (
	schema: WebpageStructuredNodeMap,
	prefix: string,
	into: Map<string, unknown>
) => {
	for (const [key, node] of Object.entries(schema)) {
		const path = buildPath(prefix, key);

		if (isContainerNode(node)) {
			collectSchemaDefaults(node.content, path, into);
			continue;
		}

		if (node.default !== undefined) {
			into.set(path, node.default);
		}
	}
};

/**
 * Resolves the values shown in the editor the same way the website does
 * (patstore-kit `getPageContent`):
 * 1. schema `default`
 * 2. unprefixed `page_data` entries (base values)
 * 3. entries prefixed with the active language (`de.`, `en.`) override the base
 *
 * The result is keyed by full path (`prefix.` + schema path).
 */
export const buildEditorValues = (
	schema: WebpageStructuredNodeMap,
	entries: WebpageStructuredValueEntry[],
	prefix = ""
): Map<string, unknown> => {
	const values = new Map<string, unknown>();
	collectSchemaDefaults(schema, prefix, values);

	for (const { path, value } of entries) {
		if (LOCALE_PATH.test(path)) {
			continue;
		}
		values.set(buildPath(prefix, path), value);
	}

	if (prefix) {
		for (const { path, value } of entries) {
			if (path.startsWith(`${prefix}.`)) {
				values.set(path, value);
			}
		}
	}

	return values;
};

export const mergeStoredValues = (
	defaults: Map<string, unknown>,
	stored: WebpageStructuredValueEntry[]
): Map<string, unknown> => {
	const merged = new Map(defaults);

	for (const { path, value } of stored) {
		merged.set(path, value);
	}

	return merged;
};

/**
 * Serializes schema values to page_data entries.
 * Collections are a single `{ path, value: [...] }` entry (patstore-kit).
 */
export const serializeValues = (
	schema: WebpageStructuredNodeMap,
	values: Map<string, unknown>,
	prefix = ""
): WebpageStructuredValueEntry[] => {
	const entries: WebpageStructuredValueEntry[] = [];

	for (const [key, node] of Object.entries(schema)) {
		const path = buildPath(prefix, key);

		if (isContainerNode(node)) {
			entries.push(...serializeValues(node.content, values, path));
			continue;
		}

		if (node.type === "collection") {
			entries.push({
				path,
				value: values.has(path)
					? getCollectionItems(values.get(path))
					: []
			});
			continue;
		}

		entries.push({
			path,
			value: values.has(path)
				? values.get(path)
				: getEmptyFieldValue(node)
		});
	}

	return entries;
};

export const valuesAreEqual = (
	left: WebpageStructuredValueEntry[],
	right: WebpageStructuredValueEntry[]
): boolean => JSON.stringify(left) === JSON.stringify(right);

export const addCollectionItem = (
	basePath: string,
	itemSchema: WebpageStructuredNodeMap,
	values: Map<string, unknown>
): Map<string, unknown> => {
	const next = new Map(values);
	const items = getCollectionItems(values.get(basePath));
	next.set(basePath, [...items, buildCollectionItem(itemSchema)]);
	return next;
};

export const removeCollectionItem = (
	basePath: string,
	_itemSchema: WebpageStructuredNodeMap,
	values: Map<string, unknown>,
	removeIndex: number
): Map<string, unknown> => {
	const next = new Map(values);
	const items = getCollectionItems(values.get(basePath));
	next.set(
		basePath,
		items.filter((_, index) => index !== removeIndex)
	);
	return next;
};

export const updateCollectionItemField = (
	basePath: string,
	index: number,
	fieldKey: string,
	fieldValue: unknown,
	values: Map<string, unknown>
): Map<string, unknown> => {
	const next = new Map(values);
	const items = getCollectionItems(values.get(basePath)).map((item) => ({
		...item
	}));
	const current = items[index] ?? {};
	items[index] = { ...current, [fieldKey]: fieldValue };
	next.set(basePath, items);
	return next;
};

const structuredLanguageKeys = [
	"de",
	"en"
] as const satisfies readonly LanguageValue[];

export const isStructuredLanguagePath = (
	path: string,
	language: LanguageValue | string
) => path === language || path.startsWith(`${language}.`);

/** `default` entries have no language prefix. Other keys own `lang` and `lang.*`. */
export const entryMatchesSchemaKey = (
	path: string,
	schemaKey: WebpageStructuredSchemaKey
) => {
	if (schemaKey === "default") {
		return !structuredLanguageKeys.some((language) =>
			isStructuredLanguagePath(path, language)
		);
	}

	return isStructuredLanguagePath(path, schemaKey);
};
