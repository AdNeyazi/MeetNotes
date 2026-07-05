Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api, defaults: { format: :json } do
    get "/", to: "root#show"

    resources :sessions, controller: "meetings", only: %i[index show create update destroy]

    namespace :auth do
      post "register", to: "registrations#create"
      post "login",    to: "sessions#create"
      post "logout",   to: "sessions#destroy"
      get  "me",       to: "me#show"
    end
  end
end
