<div id='decode_input_mode_control'>
	<svg width='0' height='0' aria-hidden='true' class='decode_input_mode_symbols'>
		<symbol id='input-mode-wolo' viewBox='0 0 24 24'><path d='m3 6 4 12 5-10 5 10 4-12'/></symbol>
		<symbol id='input-mode-place' viewBox='0 0 24 24'><circle cx='10.5' cy='10.5' r='5.5'/><path d='m15 15 5 5'/></symbol>
		<symbol id='input-mode-digipin' viewBox='0 0 24 24'><path d='M9 5 7 19m10-14-2 14M5 9h15M4 15h15'/></symbol>
		<symbol id='input-mode-plus' viewBox='0 0 24 24'><path d='M12 5v14M5 12h14'/></symbol>
	</svg>
	<button id='decode_input_mode_button' type='button' aria-label='Input mode (Wolo Code)' title='Input mode (Wolo Code)' aria-controls='decode_input_mode_picker' aria-expanded='false'>
		<svg aria-hidden='true'><use href='#input-mode-wolo'/></svg>
	</button>
	<div id='decode_input_mode_picker' role='group' aria-label='Input modes' inert>
		<?php foreach(['wolo' => 'Wolo Code', 'place' => 'Place Search', 'digipin' => 'DIGIPIN', 'plus' => 'Plus Code'] as $mode => $label) { ?>
			<button type='button' data-input-mode='<?= $mode ?>' aria-label='<?= $label ?>' title='<?= $label ?>' aria-pressed='<?= $mode === 'wolo' ? 'true' : 'false' ?>'>
				<span class='decode_input_mode_option_icon'>
					<svg aria-hidden='true'><use href='#input-mode-<?= $mode ?>'/></svg>
				</span>
			</button>
		<?php } ?>
	</div>
	<span class='decode_icon_caption' aria-hidden='true'>Input mode</span>
</div>
