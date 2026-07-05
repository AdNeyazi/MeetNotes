module Api
  class BaseController < ApplicationController
    wrap_parameters false

    rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
    rescue_from ActiveRecord::RecordInvalid, with: :render_record_invalid
    rescue_from ActionController::ParameterMissing, with: :render_parameter_missing

    private

    attr_reader :current_user

    def authenticate_user!
      payload = bearer_payload
      unless payload && payload[:type] == "access"
        render_error("Not authenticated", status: :unauthorized)
        return
      end

      @current_user = User.find_by(id: payload[:sub])
      return if @current_user

      render_error("Not authenticated", status: :unauthorized)
    end

    def bearer_payload
      token = bearer_token
      return unless token

      JsonWebToken.decode(token)
    end

    def bearer_token
      header = request.headers["Authorization"].to_s
      return unless header.match?(/\ABearer /i)

      header.sub(/\ABearer /i, "")
    end

    def user_json(user)
      {
        id: user.id,
        email: user.email,
        name: user.name,
        created_at: user.created_at.iso8601
      }
    end

    def auth_response(user)
      {
        user: user_json(user),
        access_token: JsonWebToken.encode(user_id: user.id, email: user.email),
        token_type: "bearer"
      }
    end

    def render_error(message, status:)
      render json: { detail: message }, status: status
    end

    def render_not_found(_exception = nil)
      render_error("Not found", status: :not_found)
    end

    def render_record_invalid(exception)
      message = exception.record.errors.full_messages.join(", ")
      render_error(message.presence || "Validation failed", status: :unprocessable_entity)
    end

    def render_parameter_missing(exception)
      render_error(exception.message, status: :unprocessable_entity)
    end
  end
end
