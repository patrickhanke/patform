"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import ContentEditorActionBar from "./components/ContentEditorActionBar";
import { useContentEditorState } from "./hooks/useContentEditorState";
import {
	DndContext,
	DragOverlay,
	closestCenter,
	pointerWithin,
	rectIntersection,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
	Collision,
	CollisionDetection,
	DragStartEvent,
	DragEndEvent
} from "@dnd-kit/core";
import {
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { v4 as uuidv4 } from "uuid";
import { cloneDeep } from "lodash-es";

import Canvas from "./components/Canvas";
import { PropertiesPanel } from "./content";
import type { PropertiesTab } from "./content/PropertiesPanel/PropertiesPanel";
import { PALETTE_LABELS } from "./components/Sidebar";
import {
	createSectionBlock,
	findBlockById,
	getSectionInnerBlocks,
	normalizeToSections
} from "./utils/sections";
import { cloneBlocksWithNewIds } from "./utils/cloneBlocks";
import type { TemplateDragData } from "./components/TemplatesPalette";

import type { ContentBlockStyle } from "./styles";
import "./styles.scss";
import "./styles/content-styles.scss";

export type SectionHtmlTag =
	| "section"
	| "article"
	| "aside"
	| "nav"
	| "header"
	| "footer"
	| "main"
	| "div";

export type { ContentBlockStyle } from "./styles";
export type {
	ContentBlockFlexStyle,
	SpacingScale,
	FlexAlignItems,
	FlexJustifyContent
} from "./styles";

export interface ContentBlock {
	id: string;
	name: string;
	type:
		| "text"
		| "button"
		| "divider"
		| "image"
		| "layout"
		| "section"
		| "content"
		| "spacer";
	position: number;
	value: string | any;
	active: boolean;
	/** layout: columns; section: single column `[blocks]` */
	children?: ContentBlock[][];
	/** Declarative visual style (spacing, colors, flex). */
	style?: ContentBlockStyle;
	config?: {
		columns?: string;
		alignment?: string;
		buttonText?: string;
		buttonUrl?: string;
		buttonSize?: "small" | "medium" | "large";
		buttonBackgroundColor?: string;
		buttonFontColor?: string;
		imageUrl?: string;
		imageAlt?: string;
		/** Optional target the image links to */
		imageLink?: string;
		width?: string;
		height?: string;
		objectFit?: string;
		textType?: "heading" | "paragraph" | "list";
		headingLevel?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
		listType?: "ul" | "ol";
		fontSize?: string;
		textAlign?: "left" | "center" | "right" | "justify";
		textDirection?: "ltr" | "rtl";
		spacerHeight?: string;
		htmlTag?: SectionHtmlTag;
		/** Content class reference metadata (type === "content") */
		contentTitle?: string;
		contentType?: string;
		contentId?: string;
	};
}

export interface ContentEditorProps {
	content?: ContentBlock[];
	onChange?: (content: ContentBlock[]) => void;
	className?: string;
	/** When true, canvas is a list of HTML sections (article, aside, …). Default: one implicit section. */
	multipleSections?: boolean;
}

const EMPTY_CONTENT: ContentBlock[] = [];

export default function ContentEditor({
	content = EMPTY_CONTENT,
	onChange,
	className = "",
	multipleSections = false
}: ContentEditorProps) {
	const {
		blocks,
		hasChanged,
		canUndo,
		canRedo,
		updateBlocks,
		undo,
		redo,
		reset,
		commit
	} = useContentEditorState(content, multipleSections, onChange);

	const [activeId, setActiveId] = useState<string | null>(null);
	const [selectedBlock, setSelectedBlock] = useState<ContentBlock | null>(
		null
	);
	const [propertiesTab, setPropertiesTab] =
		useState<PropertiesTab>("components");
	const dragDataRef = useRef<TemplateDragData | null>(null);

	const sensors = useSensors(
		useSensor(PointerSensor, {
			activationConstraint: {
				distance: 8
			}
		}),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates
		})
	);

	const createBlock = useCallback((paletteId: string): ContentBlock => {
		const id = uuidv4();
		const baseBlock = {
			id,
			position: 1,
			active: true
		};

		switch (paletteId) {
			case "heading":
				return {
					...baseBlock,
					name: "Titel",
					type: "text",
					value: "<h2>Titel</h2>",
					config: {
						textType: "heading",
						headingLevel: "h2",
						textAlign: "left",
						textDirection: "ltr"
					}
				};
			case "text":
				return {
					...baseBlock,
					name: "Text",
					type: "text",
					value: "<p>Text eingeben…</p>",
					config: {
						textType: "paragraph",
						textAlign: "left",
						textDirection: "ltr"
					}
				};
			case "list":
				return {
					...baseBlock,
					name: "Liste",
					type: "text",
					value: "<ul><li>Listeneintrag</li></ul>",
					config: {
						textType: "list",
						listType: "ul",
						textAlign: "left",
						textDirection: "ltr"
					}
				};
			case "button":
				return {
					...baseBlock,
					name: "Button",
					type: "button",
					value: "",
					config: {
						buttonText: "Click me",
						buttonUrl: "#",
						alignment: "center",
						buttonSize: "large",
						buttonBackgroundColor: "#007bff",
						buttonFontColor: "#ffffff"
					}
				};
			case "divider":
				return {
					...baseBlock,
					name: "Trennlinie",
					type: "divider",
					value: ""
				};
			case "spacer":
				return {
					...baseBlock,
					name: "Abstand",
					type: "spacer",
					value: "",
					config: {
						spacerHeight: "24px"
					}
				};
			case "image":
				return {
					...baseBlock,
					name: "Bild",
					type: "image",
					value: "",
					config: {
						imageUrl: "",
						imageAlt: "Image",
						alignment: "center"
					}
				};
			case "layout": {
				const columnCount = 2;
				return {
					...baseBlock,
					name: "Layout",
					type: "layout",
					value: "",
					children: Array.from({ length: columnCount }, () => []),
					config: {
						columns: "50/50"
					}
				};
			}
			case "section":
				return createSectionBlock("section");
			case "content":
				return {
					...baseBlock,
					name: "Inhaltselement",
					type: "content",
					value: "",
					config: {
						contentTitle: "",
						contentType: "",
						contentId: ""
					}
				};
			default:
				return {
					...baseBlock,
					name: "Text",
					type: "text",
					value: "<p>Text eingeben…</p>",
					config: {
						textType: "paragraph"
					}
				};
		}
	}, []);

	const handleDragStart = (event: DragStartEvent) => {
		setActiveId(event.active.id as string);
		const data = event.active.data.current as TemplateDragData | undefined;
		dragDataRef.current =
			data?.type === "template" && Array.isArray(data.content)
				? data
				: null;
	};

	const getTemplateBlocks = (): ContentBlock[] | null => {
		const content = dragDataRef.current?.content;
		if (!Array.isArray(content) || content.length === 0) {
			return null;
		}
		return cloneBlocksWithNewIds(content);
	};

	const customCollisionDetection: CollisionDetection = (args) => {
		const pointerCollisions = pointerWithin(args);
		const collisions = pointerCollisions.length
			? pointerCollisions
			: rectIntersection(args);

		if (collisions.length === 0) {
			return closestCenter(args);
		}

		// The deepest droppable wins (smallest rect). Blocks beat the canvas,
		// and layout/section columns compete with blocks: a column is smaller
		// than the layout block wrapping it (so empty columns accept drops),
		// while a block inside a column is smaller than the column (so sorting
		// between blocks still works).
		const candidates = collisions.filter(
			(collision) => collision.id.toString() !== "canvas"
		);
		if (candidates.length > 0) {
			const rectArea = (collision: Collision) => {
				const rect = args.droppableRects.get(collision.id);
				return rect ? rect.width * rect.height : Infinity;
			};
			const deepest = candidates.reduce((smallest, collision) =>
				rectArea(collision) < rectArea(smallest) ? collision : smallest
			);
			return [deepest];
		}

		return collisions;
	};

	const ensureSectionChildren = (layoutOrSection: ContentBlock) => {
		if (!layoutOrSection.children) {
			if (layoutOrSection.type === "section") {
				layoutOrSection.children = [[]];
			} else {
				const columnCount =
					layoutOrSection.config?.columns?.split("/").length || 2;
				layoutOrSection.children = Array.from(
					{ length: columnCount },
					() => []
				);
			}
		}
	};

	const removeBlockById = (
		blockList: ContentBlock[],
		id: string
	): ContentBlock | null => {
		const topIndex = blockList.findIndex((b) => b.id === id);
		if (topIndex !== -1) {
			const [removed] = blockList.splice(topIndex, 1);
			return removed || null;
		}

		for (const block of blockList) {
			if (!block.children) continue;
			for (const column of block.children) {
				if (!column) continue;
				const removed = removeBlockById(column, id);
				if (removed) return removed;
			}
		}

		return null;
	};

	const findListContaining = (
		blockList: ContentBlock[],
		id: string
	): { list: ContentBlock[]; index: number } | null => {
		const topIndex = blockList.findIndex((b) => b.id === id);
		if (topIndex !== -1) {
			return { list: blockList, index: topIndex };
		}

		for (const block of blockList) {
			if (!block.children) continue;
			for (const column of block.children) {
				if (!column) continue;
				const found = findListContaining(column, id);
				if (found) return found;
			}
		}

		return null;
	};

	/** Move a block to the position of `overIdStr`, across columns and sections. */
	const moveBlockToOver = (
		rootBlocks: ContentBlock[],
		activeIdStr: string,
		overIdStr: string
	): boolean => {
		const source = findListContaining(rootBlocks, activeIdStr);
		if (!source) return false;

		const moving = source.list[source.index]!;

		// Dropping a container into itself would detach the subtree
		if (moving.children && findBlockById([moving], overIdStr)) {
			return false;
		}

		const target = findListContaining(rootBlocks, overIdStr);
		if (!target) return false;

		const overBlock = target.list[target.index]!;
		const targetIsTopLevel = target.list === rootBlocks;

		// Sections only live at the top level, so a section hovering the inside
		// of another section is reordered next to that section
		if (moving.type === "section" && !targetIsTopLevel) {
			const sectionIndex = rootBlocks.findIndex((block) =>
				findBlockById([block], overIdStr)
			);
			if (sectionIndex === -1) return false;
			source.list.splice(source.index, 1);
			rootBlocks.splice(sectionIndex, 0, moving);
			return true;
		}

		// A block dropped on a section itself goes into that section's body
		if (moving.type !== "section" && overBlock.type === "section") {
			source.list.splice(source.index, 1);
			ensureSectionChildren(overBlock);
			overBlock.children![0]!.push(moving);
			return true;
		}

		// Removing first, then inserting at the original index of the hovered
		// block matches the preview shown while dragging.
		source.list.splice(source.index, 1);
		target.list.splice(target.index, 0, moving);
		return true;
	};

	const insertIntoDefaultSection = (
		newBlocks: ContentBlock[],
		blocksToInsert: ContentBlock[],
		overIdStr: string
	) => {
		const section = newBlocks[0];
		if (!section || section.type !== "section") {
			newBlocks.push(...blocksToInsert);
			return;
		}
		ensureSectionChildren(section);
		const inner = section.children![0]!;
		const overIndex = inner.findIndex((b) => b.id === overIdStr);
		if (overIndex === -1 || overIdStr === "canvas") {
			inner.push(...blocksToInsert);
		} else {
			inner.splice(overIndex, 0, ...blocksToInsert);
		}
	};

	const handleDropInColumn = useCallback(
		(activeIdStr: string, layoutId: string, columnIndex: number) => {
			const newBlocks = cloneDeep(blocks);
			const layoutBlock = newBlocks.find((b) => b.id === layoutId);

			// Layout/section may be nested inside a section
			const target =
				layoutBlock ||
				(() => {
					for (const section of newBlocks) {
						if (!section.children) continue;
						for (const column of section.children) {
							const found = column.find((b) => b.id === layoutId);
							if (found) return found;
						}
					}
					return null;
				})();

			if (!target) return;

			// Never drop a container into its own columns
			if (
				!activeIdStr.startsWith("sidebar-") &&
				!activeIdStr.startsWith("template-")
			) {
				const moving = findBlockById(newBlocks, activeIdStr);
				if (moving?.children && findBlockById([moving], layoutId)) {
					return;
				}
			}

			// Disallow nesting sections inside columns / other sections
			if (activeIdStr === "sidebar-section") {
				return;
			}
			if (!activeIdStr.startsWith("sidebar-")) {
				const moving = findBlockById(newBlocks, activeIdStr);
				if (moving?.type === "section") {
					return;
				}
			}

			ensureSectionChildren(target);
			if (!target.children![columnIndex]) {
				target.children![columnIndex] = [];
			}

			if (activeIdStr.startsWith("template-")) {
				const templateBlocks = getTemplateBlocks();
				if (templateBlocks) {
					target.children![columnIndex]!.push(...templateBlocks);
				}
			} else if (activeIdStr.startsWith("sidebar-")) {
				const paletteId = activeIdStr.replace("sidebar-", "");
				if (paletteId === "section") return;
				const newBlock = createBlock(paletteId);
				target.children![columnIndex]!.push(newBlock);
			} else {
				const movedBlock = removeBlockById(newBlocks, activeIdStr);
				if (movedBlock && movedBlock.type !== "section") {
					target.children![columnIndex]!.push(movedBlock);
				}
			}

			updateBlocks(newBlocks);
		},
		[blocks, createBlock, updateBlocks]
	);

	const finishDrag = () => {
		setActiveId(null);
		dragDataRef.current = null;
	};

	const handleDragEnd = (event: DragEndEvent) => {
		const { active, over } = event;

		if (!over) {
			finishDrag();
			return;
		}

		const overIdStr = over.id.toString();
		const activeIdStr = active.id.toString();

		// Dropping into a layout column or section body
		if (overIdStr.startsWith("column-")) {
			const parts = overIdStr.split("-");
			const columnIndex = parts[parts.length - 1]!;
			const layoutId = parts.slice(1, -1).join("-");
			handleDropInColumn(activeIdStr, layoutId, parseInt(columnIndex));
			finishDrag();
			return;
		}

		// Inject email template blocks
		if (activeIdStr.startsWith("template-")) {
			const templateBlocks = getTemplateBlocks();
			if (templateBlocks) {
				const newBlocks = cloneDeep(blocks);
				const overLocation = findListContaining(newBlocks, overIdStr);
				const overBlock = overLocation
					? overLocation.list[overLocation.index]!
					: null;

				if (overBlock && overBlock.type !== "section") {
					overLocation!.list.splice(
						overLocation!.index,
						0,
						...templateBlocks
					);
				} else if (overBlock?.type === "section") {
					ensureSectionChildren(overBlock);
					overBlock.children![0]!.push(...templateBlocks);
				} else if (multipleSections) {
					const lastSection = newBlocks[newBlocks.length - 1];
					if (lastSection?.type === "section") {
						ensureSectionChildren(lastSection);
						lastSection.children![0]!.push(...templateBlocks);
					}
				} else {
					insertIntoDefaultSection(
						newBlocks,
						templateBlocks,
						overIdStr
					);
				}

				updateBlocks(newBlocks);
			}
			finishDrag();
			return;
		}

		// Creating from sidebar
		if (activeIdStr.startsWith("sidebar-")) {
			const paletteId = activeIdStr.replace("sidebar-", "");

			if (paletteId === "section") {
				if (!multipleSections) {
					finishDrag();
					return;
				}
				const newSection = createBlock("section");
				const newBlocks = cloneDeep(blocks);
				const overIndex = newBlocks.findIndex((block) =>
					findBlockById([block], overIdStr)
				);
				if (overIndex === -1) {
					newBlocks.push(newSection);
				} else {
					newBlocks.splice(overIndex, 0, newSection);
				}
				updateBlocks(newBlocks);
				finishDrag();
				return;
			}

			const newBlock = createBlock(paletteId);
			const newBlocks = cloneDeep(blocks);
			const overLocation = findListContaining(newBlocks, overIdStr);
			const overBlock = overLocation
				? overLocation.list[overLocation.index]!
				: null;

			if (overBlock && overBlock.type !== "section") {
				// Drop right where the placeholder was shown
				overLocation!.list.splice(overLocation!.index, 0, newBlock);
			} else if (overBlock?.type === "section") {
				ensureSectionChildren(overBlock);
				overBlock.children![0]!.push(newBlock);
			} else if (multipleSections) {
				const lastSection = newBlocks[newBlocks.length - 1];
				if (lastSection?.type === "section") {
					ensureSectionChildren(lastSection);
					lastSection.children![0]!.push(newBlock);
				}
			} else {
				insertIntoDefaultSection(newBlocks, [newBlock], overIdStr);
			}

			updateBlocks(newBlocks);
			finishDrag();
			return;
		}

		// Reordering existing blocks
		if (active.id !== over.id) {
			const newBlocks = cloneDeep(blocks);
			if (moveBlockToOver(newBlocks, activeIdStr, overIdStr)) {
				updateBlocks(newBlocks);
			}
		}

		finishDrag();
	};

	const handleBlockUpdate = (id: string, updates: Partial<ContentBlock>) => {
		const updateBlockRecursive = (
			blockList: ContentBlock[]
		): ContentBlock[] => {
			return blockList.map((block) => {
				if (block.id === id) {
					const next = { ...block, ...updates };
					if (updates.config) {
						next.config = { ...block.config, ...updates.config };
					}
					// StylePanel sends the full desired style object (supports clearing keys)
					if (updates.style !== undefined) {
						next.style = updates.style;
					}
					const nextTag = next.config?.htmlTag;
					if (
						next.type === "section" &&
						nextTag &&
						nextTag !== block.config?.htmlTag
					) {
						next.name =
							nextTag.charAt(0).toUpperCase() + nextTag.slice(1);
					}
					return next;
				}
				if (block.children) {
					return {
						...block,
						children: block.children.map((column) =>
							updateBlockRecursive(column)
						)
					};
				}
				return block;
			});
		};

		const newBlocks = updateBlockRecursive(blocks);
		updateBlocks(newBlocks);

		if (selectedBlock?.id === id) {
			setSelectedBlock({
				...selectedBlock,
				...updates,
				config: updates.config
					? { ...selectedBlock.config, ...updates.config }
					: selectedBlock.config,
				style:
					updates.style !== undefined
						? updates.style
						: selectedBlock.style
			});
		}
	};

	const handleBlockDelete = (id: string) => {
		const target = findBlockById(blocks, id);
		if (
			target?.type === "section" &&
			blocks.filter((b) => b.type === "section").length <= 1
		) {
			return;
		}

		const deleteBlockRecursive = (
			blockList: ContentBlock[]
		): ContentBlock[] => {
			return blockList
				.filter((block) => block.id !== id)
				.map((block) => {
					if (block.children) {
						return {
							...block,
							children: block.children.map((column) =>
								deleteBlockRecursive(column)
							)
						};
					}
					return block;
				});
		};

		const newBlocks = deleteBlockRecursive(blocks);
		updateBlocks(
			newBlocks.length === 0 ? normalizeToSections([]) : newBlocks
		);

		if (selectedBlock?.id === id) {
			setSelectedBlock(null);
		}
	};

	const handleBlockDuplicate = (id: string) => {
		const duplicateInList = (list: ContentBlock[]): boolean => {
			const index = list.findIndex((block) => block.id === id);
			if (index === -1) return false;

			const blockToDuplicate = list[index]!;
			const newBlock: ContentBlock = {
				...structuredClone(blockToDuplicate),
				id: uuidv4(),
				name: `${blockToDuplicate.name} (Copy)`
			};

			if (newBlock.type === "section" && newBlock.children) {
				newBlock.children = newBlock.children.map((column) =>
					column.map((child) => ({
						...structuredClone(child),
						id: uuidv4()
					}))
				);
			}

			list.splice(index + 1, 0, newBlock);
			return true;
		};

		const newBlocks = cloneDeep(blocks);
		if (duplicateInList(newBlocks)) {
			updateBlocks(newBlocks);
			return;
		}

		for (const block of newBlocks) {
			if (!block.children) continue;
			for (const column of block.children) {
				if (duplicateInList(column)) {
					updateBlocks(newBlocks);
					return;
				}
				for (const child of column) {
					if (!child.children) continue;
					for (const nestedCol of child.children) {
						if (duplicateInList(nestedCol)) {
							updateBlocks(newBlocks);
							return;
						}
					}
				}
			}
		}
	};

	const handleBlockSelect = (block: ContentBlock | null) => {
		setSelectedBlock(block);
		if (block) {
			setPropertiesTab("settings");
		}
	};

	const getAllBlockIds = (blockList: ContentBlock[]): string[] => {
		const ids: string[] = [];

		if (!blockList) return ids;

		for (const block of blockList) {
			ids.push(block.id);
			if (block.children) {
				for (const column of block.children) {
					ids.push(...getAllBlockIds(column));
				}
			}
		}
		return ids;
	};

	useEffect(() => {
		setSelectedBlock((current) => {
			if (!current) return null;
			return findBlockById(blocks, current.id);
		});
	}, [blocks]);

	const handleReset = () => {
		reset();
		setSelectedBlock(null);
	};

	const sortableItems = multipleSections
		? blocks.map((b) => b.id)
		: getSectionInnerBlocks(blocks[0]).map((b) => b.id);

	return (
		<div className={`content-editor ${className}`}>
			<DndContext
				sensors={sensors}
				collisionDetection={customCollisionDetection}
				onDragStart={handleDragStart}
				onDragEnd={handleDragEnd}
			>
				<div className="content-editor-body">
					<div className="content-editor-main">
						<SortableContext
							items={
								sortableItems.length
									? sortableItems
									: getAllBlockIds(blocks)
							}
							strategy={verticalListSortingStrategy}
						>
							<Canvas
								blocks={blocks}
								multipleSections={multipleSections}
								selectedBlock={selectedBlock}
								onBlockSelect={handleBlockSelect}
								onBlockUpdate={handleBlockUpdate}
								onBlockDelete={handleBlockDelete}
								onBlockDuplicate={handleBlockDuplicate}
							/>
						</SortableContext>
					</div>

					<PropertiesPanel
						selectedBlock={selectedBlock}
						onBlockUpdate={handleBlockUpdate}
						multipleSections={multipleSections}
						tab={propertiesTab}
						onTabChange={setPropertiesTab}
					/>
				</div>

				<DragOverlay>
					{activeId ? (
						<div className="drag-overlay">
							{activeId.toString().startsWith("template-")
								? dragDataRef.current?.title || "Template"
								: activeId.toString().startsWith("sidebar-")
									? PALETTE_LABELS[
											activeId
												.toString()
												.replace("sidebar-", "")
										] || "Element"
									: findBlockById(blocks, activeId.toString())
											?.name || "Block"}
						</div>
					) : null}
				</DragOverlay>
			</DndContext>

			<ContentEditorActionBar
				open={hasChanged}
				onSave={commit}
				onReset={handleReset}
				onUndo={undo}
				onRedo={redo}
				canUndo={canUndo}
				canRedo={canRedo}
			/>
		</div>
	);
}
