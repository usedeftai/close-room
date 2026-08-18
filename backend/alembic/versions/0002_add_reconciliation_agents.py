"""add reconciliation agents

Revision ID: b2f3c8d91e4a
Revises: a160a666c30a
Create Date: 2026-08-17 19:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'b2f3c8d91e4a'
down_revision: Union[str, Sequence[str], None] = 'a160a666c30a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create reconciliation_agents, reconciliation_agent_skills tables and add agent_id to recon_sessions."""
    # Extend the session_event_type enum with new values for fork operations
    op.execute("ALTER TYPE session_event_type ADD VALUE IF NOT EXISTS 'fork_created'")
    op.execute("ALTER TYPE session_event_type ADD VALUE IF NOT EXISTS 'fork_context'")

    # Create the provider_name enum type
    op.create_table(
        'reconciliation_agents',
        sa.Column('org_id', sa.UUID(), nullable=False),
        sa.Column('created_by_user_id', sa.UUID(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column(
            'provider',
            sa.Enum('anthropic', 'grok', name='provider_name'),
            nullable=False,
        ),
        sa.Column('system_prompt', sa.Text(), nullable=False),
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['created_by_user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['org_id'], ['organizations.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_reconciliation_agents_org_id', 'reconciliation_agents', ['org_id'], unique=False)
    op.create_index('ix_reconciliation_agents_created_by_user_id', 'reconciliation_agents', ['created_by_user_id'], unique=False)

    op.create_table(
        'reconciliation_agent_skills',
        sa.Column('agent_id', sa.UUID(), nullable=False),
        sa.Column('skill_key', sa.String(), nullable=False),
        sa.Column('skill_label', sa.String(), nullable=False),
        sa.Column('skill_description', sa.Text(), nullable=False, server_default=''),
        sa.Column('prompt_injection', sa.Text(), nullable=False, server_default=''),
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['agent_id'], ['reconciliation_agents.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_reconciliation_agent_skills_agent_id', 'reconciliation_agent_skills', ['agent_id'], unique=False)

    # Add agent_id FK column to recon_sessions
    op.add_column(
        'recon_sessions',
        sa.Column('agent_id', sa.UUID(), nullable=True),
    )
    op.create_foreign_key(
        'fk_recon_sessions_agent_id',
        'recon_sessions',
        'reconciliation_agents',
        ['agent_id'],
        ['id'],
        ondelete='SET NULL',
    )


def downgrade() -> None:
    """Drop reconciliation agent tables and remove agent_id from recon_sessions."""
    op.drop_constraint('fk_recon_sessions_agent_id', 'recon_sessions', type_='foreignkey')
    op.drop_column('recon_sessions', 'agent_id')

    op.drop_index('ix_reconciliation_agent_skills_agent_id', table_name='reconciliation_agent_skills')
    op.drop_table('reconciliation_agent_skills')

    op.drop_index('ix_reconciliation_agents_created_by_user_id', table_name='reconciliation_agents')
    op.drop_index('ix_reconciliation_agents_org_id', table_name='reconciliation_agents')
    op.drop_table('reconciliation_agents')

    # Drop the enum type
    sa.Enum(name='provider_name').drop(op.get_bind(), checkfirst=True)
