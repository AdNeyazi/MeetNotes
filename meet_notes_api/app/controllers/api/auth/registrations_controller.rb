module Api
  module Auth
    class RegistrationsController < BaseController
      def create
        user = User.new(registration_params)

        if user.save
          render json: auth_response(user), status: :ok
        elsif email_taken?(user)
          render_error("Email already registered", status: :bad_request)
        else
          render_error(user.errors.full_messages.join(", "), status: :unprocessable_entity)
        end
      end

      private

      def registration_params
        params.permit(:email, :password, :name)
      end

      def email_taken?(user)
        user.errors.details[:email].any? { |error| error[:error] == :taken }
      end
    end
  end
end
