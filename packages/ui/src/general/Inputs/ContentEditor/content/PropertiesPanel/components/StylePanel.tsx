"use client";

import ColorPicker from "../../../../ColorPicker/ColorPicker";
import type { ContentBlock } from "../../../ContentEditor";
import {
	SPACING_OPTIONS,
	blockSupportsSizing,
	resolveColor,
	type ContentBlockStyle,
	type FlexAlignItems,
	type FlexJustifyContent,
	type SpacingScale
} from "../../../styles";

const ALIGN_ITEMS: { value: FlexAlignItems; label: string }[] = [
	{ value: "flex-start", label: "Start" },
	{ value: "center", label: "Center" },
	{ value: "flex-end", label: "End" },
	{ value: "stretch", label: "Stretch" },
	{ value: "baseline", label: "Baseline" }
];

const JUSTIFY_CONTENT: { value: FlexJustifyContent; label: string }[] = [
	{ value: "flex-start", label: "Start" },
	{ value: "center", label: "Center" },
	{ value: "flex-end", label: "End" },
	{ value: "space-between", label: "Space between" },
	{ value: "space-around", label: "Space around" },
	{ value: "space-evenly", label: "Space evenly" }
];

function StyleColorField({
	label,
	value,
	fallback,
	onChange,
	onClear
}: {
	label: string;
	value?: string;
	/** Color shown in the picker while no value is set */
	fallback: string;
	onChange: (color: string) => void;
	onClear: () => void;
}) {
	const cssColor = resolveColor(value) || fallback;

	return (
		<div className="property-group">
			<label className="property-label">{label}</label>
			<div className="style-color-trigger">
				<ColorPicker value={cssColor} onChange={onChange} isOverlay />
				{value && (
					<button
						type="button"
						className="property-clear-btn"
						onClick={onClear}
					>
						Entfernen
					</button>
				)}
			</div>
		</div>
	);
}

const StylePanel = ({
	selectedBlock,
	onStyleChange
}: {
	selectedBlock: ContentBlock;
	onStyleChange: (style: ContentBlockStyle) => void;
}) => {
	const style = selectedBlock.style || {};
	const showSizing = blockSupportsSizing(selectedBlock.type);
	const showFlex = selectedBlock.type === "layout";

	const patch = (partial: ContentBlockStyle) => {
		onStyleChange({
			...style,
			...partial,
			flex: partial.flex ? { ...style.flex, ...partial.flex } : style.flex
		});
	};

	const clearKey = (key: keyof ContentBlockStyle) => {
		const next = { ...style };
		delete next[key];
		onStyleChange(next);
	};

	return (
		<div className="style-panel">
			<StyleColorField
				label="Hintergrundfarbe"
				value={style.backgroundColor}
				fallback="#ffffff"
				onChange={(color) => patch({ backgroundColor: color })}
				onClear={() => clearKey("backgroundColor")}
			/>

			{selectedBlock.type !== "text" && (
				<StyleColorField
					label="Textfarbe"
					value={style.color}
					fallback="#333333"
					onChange={(color) => patch({ color })}
					onClear={() => clearKey("color")}
				/>
			)}

			{showSizing && (
				<>
					<div className="property-group">
						<label className="property-label">Padding</label>
						<select
							className="property-select"
							value={style.padding || ""}
							onChange={(e) => {
								const value = e.target.value as
									| SpacingScale
									| "";
								if (!value) clearKey("padding");
								else patch({ padding: value });
							}}
						>
							<option value="">Standard</option>
							{SPACING_OPTIONS.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</div>

					<div className="property-group">
						<label className="property-label">Margin</label>
						<select
							className="property-select"
							value={style.margin || ""}
							onChange={(e) => {
								const value = e.target.value as
									| SpacingScale
									| "";
								if (!value) clearKey("margin");
								else patch({ margin: value });
							}}
						>
							<option value="">Standard</option>
							{SPACING_OPTIONS.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</div>
				</>
			)}

			{showFlex && (
				<>
					<div className="property-group">
						<label className="property-label">Align Items</label>
						<select
							className="property-select"
							value={style.flex?.alignItems || "stretch"}
							onChange={(e) =>
								patch({
									flex: {
										alignItems: e.target
											.value as FlexAlignItems
									}
								})
							}
						>
							{ALIGN_ITEMS.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</div>

					<div className="property-group">
						<label className="property-label">
							Justify Content
						</label>
						<select
							className="property-select"
							value={style.flex?.justifyContent || "flex-start"}
							onChange={(e) =>
								patch({
									flex: {
										justifyContent: e.target
											.value as FlexJustifyContent
									}
								})
							}
						>
							{JUSTIFY_CONTENT.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</div>

					<div className="property-group">
						<label className="property-label">Gap</label>
						<select
							className="property-select"
							value={style.flex?.gap || "md"}
							onChange={(e) =>
								patch({
									flex: {
										gap: e.target.value as SpacingScale
									}
								})
							}
						>
							{SPACING_OPTIONS.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</div>

					<div className="property-group">
						<label className="property-label">Flex Wrap</label>
						<input
							type="checkbox"
							className="property-checkbox"
							checked={Boolean(style.flex?.wrap)}
							onChange={(e) =>
								patch({
									flex: { wrap: e.target.checked }
								})
							}
						/>
					</div>

					<div className="property-group">
						<label className="property-label">
							Auf Mobile als Spalte
						</label>
						<input
							type="checkbox"
							className="property-checkbox"
							checked={Boolean(style.flex?.changeToColumn)}
							onChange={(e) =>
								patch({
									flex: {
										changeToColumn: e.target.checked
									}
								})
							}
						/>
					</div>
				</>
			)}
		</div>
	);
};

export default StylePanel;
