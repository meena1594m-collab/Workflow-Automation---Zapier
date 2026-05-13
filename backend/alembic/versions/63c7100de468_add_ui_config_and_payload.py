"""add_ui_config_and_payload

Revision ID: 63c7100de468
Revises: a118c83be74b
Create Date: 2026-05-13 16:04:05.196600

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '63c7100de468'
down_revision: Union[str, Sequence[str], None] = 'a118c83be74b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('workflows', sa.Column('ui_config', sa.JSON(), server_default='{}', nullable=False))
    op.add_column('execution_logs', sa.Column('payload', sa.JSON(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('execution_logs', 'payload')
    op.drop_column('workflows', 'ui_config')
