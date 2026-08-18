from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """Base for all request/response schemas.

    Python/SQLAlchemy stay snake_case internally; the wire format is camelCase
    to match the frontend's TypeScript conventions. `populate_by_name=True`
    means snake_case keys are still accepted on input, so this is additive,
    not a breaking change to anything already working.
    """

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
