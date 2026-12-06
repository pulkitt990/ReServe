"""add_auth_and_food_safety_fields

Revision ID: b7e1c4a9d201
Revises: ca39d5fea89e
Create Date: 2026-12-06 17:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b7e1c4a9d201'
down_revision: Union[str, Sequence[str], None] = 'ca39d5fea89e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _column_names(inspector, table_name: str) -> set[str]:
    return {col['name'] for col in inspector.get_columns(table_name)}


def upgrade() -> None:
    """Idempotently add auth profile fields, food-safety metadata, and audit_logs."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if 'users' in tables:
        user_cols = _column_names(inspector, 'users')
        if 'full_name' not in user_cols:
            op.add_column('users', sa.Column('full_name', sa.String(), nullable=True))
        if 'auth_provider' not in user_cols:
            op.add_column(
                'users',
                sa.Column('auth_provider', sa.String(), nullable=False, server_default='email'),
            )

    if 'listings' in tables:
        listing_cols = _column_names(inspector, 'listings')
        if 'allergens' not in listing_cols:
            op.add_column('listings', sa.Column('allergens', sa.JSON(), nullable=True))
        if 'storage_temp' not in listing_cols:
            op.add_column('listings', sa.Column('storage_temp', sa.String(), nullable=True))
        if 'packaging_condition' not in listing_cols:
            op.add_column('listings', sa.Column('packaging_condition', sa.String(), nullable=True))
        if 'handover_code' not in listing_cols:
            op.add_column('listings', sa.Column('handover_code', sa.String(), nullable=True))
        if 'pickup_notes' not in listing_cols:
            op.add_column('listings', sa.Column('pickup_notes', sa.Text(), nullable=True))

    if 'audit_logs' not in tables:
        op.create_table(
            'audit_logs',
            sa.Column('id', sa.String(), nullable=False),
            sa.Column('actor_user_id', sa.String(), nullable=True),
            sa.Column('actor_email', sa.String(), nullable=True),
            sa.Column('actor_role', sa.String(), nullable=True),
            sa.Column('action', sa.String(), nullable=False),
            sa.Column('target_type', sa.String(), nullable=False),
            sa.Column('target_id', sa.String(), nullable=True),
            sa.Column('detail', sa.Text(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint('id'),
        )
        op.create_index(op.f('ix_audit_logs_action'), 'audit_logs', ['action'], unique=False)
        op.create_index(op.f('ix_audit_logs_created_at'), 'audit_logs', ['created_at'], unique=False)


def downgrade() -> None:
    """Revert auth, food-safety, and audit_logs additions."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if 'audit_logs' in tables:
        op.drop_index(op.f('ix_audit_logs_created_at'), table_name='audit_logs')
        op.drop_index(op.f('ix_audit_logs_action'), table_name='audit_logs')
        op.drop_table('audit_logs')

    if 'listings' in tables:
        listing_cols = _column_names(inspector, 'listings')
        for col in ('pickup_notes', 'handover_code', 'packaging_condition', 'storage_temp', 'allergens'):
            if col in listing_cols:
                op.drop_column('listings', col)

    if 'users' in tables:
        user_cols = _column_names(inspector, 'users')
        for col in ('auth_provider', 'full_name'):
            if col in user_cols:
                op.drop_column('users', col)
