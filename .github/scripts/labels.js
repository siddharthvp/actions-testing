'use strict';

const wizards = require( './wizards.json' );

const components = new Map(
	Object.entries( wizards ).map( ( [ id, wizard ] ) => [ wizard.name, id ] )
);
components.set( 'Multiple wizards / general issue (meta)', 'meta' );

async function ensureLabels( github, repo ) {
	const api = github.rest.issues;
	const labels = await github.paginate( api.listLabelsForRepo, repo );
	const colors = { bug: 'd73a4a', enhancement: 'a2eeef', meta: 'ced4da' };
	for ( const name of [ 'bug', 'enhancement', ...components.values() ] ) {
		if ( !labels.some( ( label ) => label.name.toLowerCase() === name ) ) {
			await api.createLabel( { ...repo, name, color: colors[ name ] || 'bfdadc' } );
		}
	}
}

async function labelIssue( api, repo, issue ) {
	// The dropdown is the first field. Never use free-form text as a label.
	const match = /^### Which wizard is affected\?\s*\n([^\n]+)/.exec( issue.body || '' );
	const selected = match && components.get( match[ 1 ].trim() );
	if ( !selected ) {
		return;
	}
	const target = { ...repo, issue_number: issue.number };
	const current = issue.labels.map( ( label ) => label.name );
	if ( !current.includes( selected ) ) {
		await api.addLabels( { ...target, labels: [ selected ] } );
	}
	for ( const name of components.values() ) {
		if ( name !== selected && current.includes( name ) ) {
			await api.removeLabel( { ...target, name } );
		}
	}
}

module.exports = { ensureLabels, labelIssue, components };
